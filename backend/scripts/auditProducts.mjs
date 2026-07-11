import mongoose from "mongoose";
import CanonicalProduct from "../models/CanonicalProduct.js";

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/price_tracker";

async function main() {
  await mongoose.connect(MONGODB_URI);
  console.log("Connected to MongoDB\n");

  const products = await CanonicalProduct.find({}).lean();
  console.log(`Total products: ${products.length}`);

  // Category breakdown
  const cats = {};
  for (const p of products) {
    const c = p.category || "unknown";
    cats[c] = (cats[c] || 0) + 1;
  }
  console.log("\nBy category:");
  for (const [c, n] of Object.entries(cats).sort((a, b) => b[1] - a[1])) {
    console.log(`  ${c}: ${n}`);
  }

  // Store coverage
  let with2 = 0, with3 = 0;
  for (const p of products) {
    if (p.matchedStores >= 2) with2++;
    if (p.matchedStores >= 3) with3++;
  }
  console.log(`\nCross-store: ${with2} (2+), ${with3} (3)`);

  // Spec coverage
  const specFields = Object.keys(products[0]?.specifications || {}).filter(f => f !== "_id" && f !== "_source");
  const fieldCounts = {};
  for (const f of specFields) {
    fieldCounts[f] = 0;
  }
  for (const p of products) {
    for (const f of specFields) {
      if (p.specifications?.[f]) fieldCounts[f]++;
    }
  }
  console.log("\nSpec field coverage (# of products with field):");
  for (const [f, n] of Object.entries(fieldCounts).sort((a, b) => b[1] - a[1])) {
    if (n > 0) console.log(`  ${f.padEnd(20)} ${n}/${products.length}`);
  }

  // Products with _source tracking
  const withSource = products.filter(p => p.specifications?._source && Object.keys(p.specifications._source).length > 0);
  console.log(`\nProducts with spec _source tracking: ${withSource.length}`);

  // Check for duplicate URLs across products
  const urlMap = new Map();
  for (const p of products) {
    for (const s of p.stores || []) {
      if (!s.url) continue;
      const key = s.url.trim().toLowerCase();
      if (!urlMap.has(key)) urlMap.set(key, []);
      urlMap.get(key).push({ id: p._id, name: p.normalizedTitle?.slice(0, 40), store: s.store });
    }
  }
  const duplicates = [...urlMap.entries()].filter(([, entries]) => entries.length > 1);
  if (duplicates.length > 0) {
    console.log(`\nDuplicate URL assignments (${duplicates.length} URLs appear in multiple products):`);
    for (const [url, entries] of duplicates.slice(0, 10)) {
      console.log(`  ${url.slice(0, 60)}`);
      for (const e of entries) {
        console.log(`    ${e.name} (${e.store})`);
      }
    }
    if (duplicates.length > 10) console.log(`  ... and ${duplicates.length - 10} more`);
  } else {
    console.log("\nNo duplicate URL assignments found.");
  }

  // Potential false matches: same brand+category with very different prices
  console.log("\nPotential false matches (same brand+category, price ratio > 2.0):");
  for (const p of products) {
    if (!p.stores || p.stores.length < 2) continue;
    const prices = p.stores.map(s => s.currentPrice).filter(pr => Number.isFinite(pr) && pr > 0);
    if (prices.length >= 2) {
      const min = Math.min(...prices);
      const max = Math.max(...prices);
      if (min > 0 && max / min > 2.0) {
        console.log(`  [${p.category}] ${(p.normalizedTitle || "").slice(0, 60)}`);
        console.log(`    Prices: ${prices.map(pr => "₹" + pr).join(", ")} (ratio: ${(max/min).toFixed(2)})`);
      }
    }
  }

  // Products with missing canonical title
  const noTitle = products.filter(p => !p.normalizedTitle);
  if (noTitle.length > 0) {
    console.log(`\nProducts without title: ${noTitle.length}`);
  }

  await mongoose.disconnect();
  console.log("\nDone.");
}

main().catch(err => { console.error(err); process.exit(1); });
