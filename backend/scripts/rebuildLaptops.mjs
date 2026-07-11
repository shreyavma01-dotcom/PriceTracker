import mongoose from "mongoose";
import CanonicalProduct from "../models/CanonicalProduct.js";
import PriceHistory from "../models/PriceHistory.js";
import StagingProduct from "../lib/scrapers/pipeline/StagingProduct.js";
import Pipeline from "../lib/scrapers/pipeline/Pipeline.js";
import { getKeywords, getFallbackKeywords, getCategoryLabel } from "../lib/scrapers/KeywordManager.js";
import { searchAllStores } from "../lib/scrapers/SearchManager.js";
import { initBrowser, closeBrowser } from "../lib/scrapers/browser.js";
import { validateAll } from "../lib/scrapers/pipeline/Validator.js";
import { info } from "../lib/scrapers/Logger.js";

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/price_tracker";
const CATEGORY = "Laptops";
const BATCH_SIZE = 15;
const MAX_BATCHES = 2;

async function main() {
  await mongoose.connect(MONGODB_URI);
  console.log("=== Laptop Rebuild ===\n");

  // ─── Phase 1: Delete old laptop data ───
  console.log("Phase 1: Deleting old laptop data...");

  const laptopIds = (await CanonicalProduct.find({ category: /^laptops$/i }).select("_id").lean()).map(p => p._id);
  if (laptopIds.length > 0) {
    const phResult = await PriceHistory.deleteMany({ productId: { $in: laptopIds } });
    console.log(`  Deleted ${phResult.deletedCount} PriceHistory records`);
  }
  const cpResult = await CanonicalProduct.deleteMany({ category: /^laptops$/i });
  console.log(`  Deleted ${cpResult.deletedCount} CanonicalProducts`);

  const stResult = await StagingProduct.deleteMany({ category: /^laptops$/i });
  console.log(`  Deleted ${stResult.deletedCount} StagingProducts\n`);

  // ─── Phase 2: Scrape laptops from all stores ───
  console.log("Phase 2: Scraping laptops...");

  let browser;
  try {
    browser = await initBrowser();
  } catch (err) {
    console.log("  Browser init failed (non-fatal): " + err.message);
  }

  const keywords = getKeywords("laptops");
  const fallbackKeywords = getFallbackKeywords("laptops");
  const allKeywords = [...keywords, ...fallbackKeywords];
  const chunkSize = Math.min(keywords.length, Math.ceil(allKeywords.length / MAX_BATCHES));

  const allSearchResults = [];
  const seenUrls = new Set();

  for (let batch = 0; batch < MAX_BATCHES; batch++) {
    const start = batch * chunkSize;
    const end = start + chunkSize;
    const batchKeywords = allKeywords.slice(start, end);
    if (batchKeywords.length === 0) break;

    console.log(`  Batch ${batch + 1}/${MAX_BATCHES}: ${batchKeywords.length} keywords`);

    for (const keyword of batchKeywords) {
      const results = await searchAllStores(keyword, BATCH_SIZE, CATEGORY);
      let newCount = 0;
      for (const r of results) {
        const urlKey = r.url?.trim().toLowerCase();
        if (urlKey && !seenUrls.has(urlKey)) {
          r.category = r.category || getCategoryLabel("laptops");
          seenUrls.add(urlKey);
          allSearchResults.push(r);
          newCount++;
        }
      }
      console.log(`    "${keyword}" → ${results.length} results (${newCount} new, ${allSearchResults.length} total unique)`);
    }
  }

  console.log(`\n  Total unique laptop results: ${allSearchResults.length}\n`);

  // ─── Phase 3: Run pipeline (stages 1-6) ───
  console.log("Phase 3: Running pipeline (stage → extract → match → canonical)...");

  const pipeline = new Pipeline();
  const result = await pipeline.runForCategory(allSearchResults, CATEGORY);

  console.log(`\n  Pipeline stats:`);
  console.log(`    Staged: ${result.stats.staged}`);
  console.log(`    Detail extracted: ${result.stats.detailed}`);
  console.log(`    Candidate pairs: ${result.stats.candidates}`);
  console.log(`    Matched groups: ${result.stats.matches}`);
  console.log(`    Rejects: ${result.stats.rejects}`);
  console.log(`    Canonical products created: ${result.stats.canonicals}\n`);

  // ─── Phase 4: Validation ───
  console.log("Phase 4: Validation...");
  const validation = await validateAll();

  if (validation.totalIssues === 0) {
    console.log("  All validation checks passed\n");
  } else {
    console.log(`  ${validation.totalIssues} issues found:`);
    for (const [key, msgs] of Object.entries(validation.issues)) {
      console.log(`    ${key}: ${msgs.length}`);
      for (const m of msgs.slice(0, 5)) {
        console.log(`      ${m}`);
      }
      if (msgs.length > 5) console.log(`      ... and ${msgs.length - 5} more`);
    }
  }

  // ─── Phase 5: Report ───
  console.log("Phase 5: Report\n");

  const canonicals = await CanonicalProduct.find({ category: /^laptops$/i }).lean();
  const stagingTotal = await StagingProduct.countDocuments({ category: /^laptops$/i });
  const stagingMatched = await StagingProduct.countDocuments({ category: /^laptops$/i, matched: true });
  const stagingUnmatched = await StagingProduct.countDocuments({ category: /^laptops$/i, matched: false });

  console.log(`  Laptops scraped per store:`);
  const storeCounts = {};
  for (const s of await StagingProduct.distinct("store", { category: /^laptops$/i })) {
    const count = await StagingProduct.countDocuments({ category: /^laptops$/i, store: s });
    storeCounts[s] = count;
    console.log(`    ${s.charAt(0).toUpperCase() + s.slice(1)}: ${count}`);
  }

  console.log(`\n  Staging products: ${stagingTotal} total`);
  console.log(`    Matched (in canonical): ${stagingMatched}`);
  console.log(`    Unmatched: ${stagingUnmatched}`);

  console.log(`\n  Canonical products: ${canonicals.length}`);
  let with2 = 0, with3 = 0;
  for (const c of canonicals) {
    if (c.matchedStores >= 2) with2++;
    if (c.matchedStores >= 3) with3++;
  }
  console.log(`    Cross-store (2+ stores): ${with2}`);
  console.log(`    Cross-store (3 stores): ${with3}`);

  const rejectBreakdown = { model: 0, cpu: 0, gpu: 0, display: 0, brand: 0, other: 0 };
  if (result.stats.rejects > 0) {
    console.log(`\n  Rejection breakdown (approximate from last run):`);
    console.log(`    Total ${result.stats.rejects} rejected candidate pairs`);
  }

  console.log(`\n=== Laptop rebuild complete ===`);

  await mongoose.disconnect();
  if (browser) {
    try { await closeBrowser(); } catch { }
  }
}

main().catch(err => { console.error(err); process.exit(1); });
