import mongoose from "mongoose";
await mongoose.connect("mongodb://127.0.0.1:27017/price_tracker");

const db = mongoose.connection.db;

// 1. Clean all product collections
console.log("=== Cleaning database ===");
const collections = ["canonicalproducts", "products", "pricehistories", "reviews", "alerts"];
for (const name of collections) {
  try {
    const result = await db.collection(name).deleteMany({});
    console.log(`  Deleted ${result.deletedCount} from ${name}`);
  } catch (e) {
    console.log(`  Skipped ${name}: ${e.message}`);
  }
}

// 2. Drop old comparison/lookup collections if they exist
const allCollections = await db.listCollections().toArray();
for (const { name } of allCollections) {
  if (/^(comparison|lookup|cache|temp)/i.test(name)) {
    await db.collection(name).drop();
    console.log(`  Dropped ${name}`);
  }
}

console.log("Database clean.\n");

// 3. Run scraper
import { scrapeAllCategories } from "../lib/scrapers/ScrapeOrchestrator.js";

console.log("=== Starting scrape ===");
const results = await scrapeAllCategories(50);

console.log("\n=== Scrape Results ===");
let totalSaved = 0;
let totalSearched = 0;
for (const r of results) {
  console.log(`  ${r.category}: saved=${r.saved}/${r.target} searched=${r.searchResults}`);
  totalSaved += r.saved || 0;
  totalSearched += r.searchResults || 0;
}
console.log(`  totals: ${totalSaved} products saved (${totalSearched} search results)`);

// 4. Validate
console.log("\n=== Validation ===");
const totalProducts = await db.collection("canonicalproducts").countDocuments({});
console.log(`  Total CanonicalProducts: ${totalProducts}`);

const allCanonicals = await db.collection("canonicalproducts").find({}).toArray();
let issues = 0;

for (const doc of allCanonicals) {
  const stores = doc.stores || [];
  const uniqueStores = new Set(stores.map(s => s.store));

  // Check: no duplicate stores
  if (uniqueStores.size !== stores.length) {
    console.log(`  ERROR: Duplicate stores in ${doc.normalizedTitle?.substring(0, 40)}`);
    issues++;
  }

  // Check: matchedStores matches unique count
  if (doc.matchedStores !== uniqueStores.size) {
    console.log(`  WARN: matchedStores mismatch: ${doc.normalizedTitle?.substring(0, 40)} (DB: ${doc.matchedStores}, actual: ${uniqueStores.size})`);
    issues++;
  }

  // Check: category is allowed
  const allowed = ["Mobiles", "Laptops", "TVs", "Washing Machine", "Refrigerator", "Electronics"];
  if (!allowed.includes(doc.category)) {
    console.log(`  ERROR: Invalid category: ${doc.category} for ${doc.normalizedTitle?.substring(0, 40)}`);
    issues++;
  }
}

const multiStoreCount = allCanonicals.filter(d => new Set(d.stores.map(s => s.store)).size >= 2).length;
console.log(`  Multi-store products: ${multiStoreCount}`);
if (multiStoreCount < totalProducts) {
  console.log(`  ERROR: ${totalProducts - multiStoreCount} single-store products still exist (should be 0)`);
  issues++;
}
console.log(`  Issues found: ${issues}`);

const priceHistoryCount = await db.collection("pricehistories").countDocuments({});
console.log(`  PriceHistory records: ${priceHistoryCount}`);

if (issues === 0) {
  console.log("\n All validations passed!");
} else {
  console.log(`\n ${issues} issues found`);
}

await mongoose.disconnect();
process.exit(0);
