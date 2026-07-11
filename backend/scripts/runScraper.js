import mongoose from "mongoose";
import { scrapeAllCategories } from "../lib/scrapers/ScrapeOrchestrator.js";
import { getCategoryNames } from "../lib/scrapers/KeywordManager.js";

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/price_tracker";

async function main() {
  const args = process.argv.slice(2);
  const help = args.includes("--help") || args.includes("-h");
  const dryRun = args.includes("--dry-run");

  const validCategories = getCategoryNames();
  const categories = args.filter(a => !a.startsWith("-")).map(a => a.toLowerCase());
  const filtered = categories.length > 0 ? categories.filter(c => validCategories.includes(c)) : validCategories;

  if (help) {
    console.log(`
Usage: node scripts/runScraper.js [categories] [options]

Categories (default: all):
  ${validCategories.join("\n  ")}

Options:
  --dry-run          Print what would be scraped without saving
  -h, --help         Show this help
    `);
    process.exit(0);
  }

  console.log(`[Scraper] Connecting to MongoDB...`);
  await mongoose.connect(MONGODB_URI);
  console.log(`[Scraper] Connected. Starting scrape for: ${filtered.join(", ")}${dryRun ? " (DRY RUN)" : ""}`);

  const startTime = Date.now();
  const results = await scrapeAllCategories(50);
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);

  console.log(`\n${"=".repeat(50)}`);
  console.log(`SCRAPE COMPLETE (${elapsed}s)`);
  console.log(`${"=".repeat(50)}`);

  let totalSaved = 0;
  let totalSearched = 0;
  for (const r of results) {
    console.log(`  ${r.category}: saved=${r.saved}/${r.target} searched=${r.searchResults}`);
    totalSaved += r.saved || 0;
    totalSearched += r.searchResults || 0;
  }
  console.log(`  Total: ${totalSaved} products saved (${totalSearched} search results)`);

  await mongoose.disconnect();
  console.log(`\nDone.`);
}

main().catch(err => {
  console.error("[runScraper] Fatal:", err);
  process.exit(1);
});
