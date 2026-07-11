import mongoose from "mongoose";
await mongoose.connect("mongodb://127.0.0.1:27017/price_tracker");

const db = mongoose.connection.db;
const canonicals = await db.collection("canonicalproducts").find({}).toArray();
console.log(`Checking ${canonicals.length} canonical products for false store matches...`);

function levenshteinSimilarity(a, b) {
  if (!a && !b) return 1;
  if (!a || !b) return 0;
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return 1 - dp[m][n] / Math.max(m, n);
}

const MARKETING_WORDS = /\b(gaming laptop|best seller|latest|new|2024|2025|2026|offer|sale|online|free delivery|discount|special|premium|limited edition|thin and light|ultrabook|notebook|copilot|ai pc|intel powered|mso|office|business|professional|daily use|black|white|grey|silver|blue|space gray|starlight|midnight)\b/gi;

function norm(s) {
  return (s || "").toLowerCase().replace(MARKETING_WORDS, "").replace(/[^a-z0-9]/g, "").trim();
}

let removedStores = 0;
let deletedCanonicals = 0;
let fixedCanonicals = 0;

for (const doc of canonicals) {
  const stores = doc.stores || [];
  if (stores.length < 2) continue;

  // Build a map of store name -> store offer (skip those without names)
  const named = stores.filter(s => s.name && s.name.length > 5);
  if (named.length < 2) continue;

  // Compare each store's name against every other store's name
  // A store is "valid" if its name is similar (>= 0.4) to at least half of the others
  const scores = {};
  for (const s of named) {
    scores[s.store] = { valid: 0, total: 0, store: s };
  }

  for (let i = 0; i < named.length; i++) {
    for (let j = i + 1; j < named.length; j++) {
      const a = named[i], b = named[j];
      const sim = levenshteinSimilarity(norm(a.name), norm(b.name));
      if (sim >= 0.4) {
        scores[a.store].valid++;
        scores[b.store].valid++;
      }
      scores[a.store].total++;
      scores[b.store].total++;
    }
  }

  // Identify outliers: stores whose name doesn't match the majority
  const maxValid = Math.max(...Object.values(scores).map(s => s.valid));
  const outliers = Object.entries(scores).filter(([, s]) => s.total > 0 && s.valid < Math.max(1, maxValid * 0.5)).map(([store]) => store);

  if (outliers.length === 0) continue;

  const validStores = stores.filter(s => !outliers.includes(s.store));
  for (const store of outliers) {
    const s = stores.find(x => x.store === store);
    console.log(`  REMOVE ${store} from ${doc._id}: "${(s?.name || "").substring(0, 50)}" differs from group`);
    removedStores++;
  }

  if (validStores.length < 2) {
    await db.collection("canonicalproducts").deleteOne({ _id: doc._id });
    console.log(`  DELETE canonical ${doc._id}: only ${validStores.length} valid store(s) remain`);
    deletedCanonicals++;
  } else {
    const prices = validStores.map(s => s.currentPrice).filter(p => Number.isFinite(p) && p > 0);
    const minPrice = prices.length ? Math.min(...prices) : 0;
    const cs = prices.length ? validStores.find(s => s.currentPrice === minPrice)?.store || "" : "";
    await db.collection("canonicalproducts").updateOne(
      { _id: doc._id },
      { $set: { stores: validStores, cheapestPrice: minPrice, cheapestStore: cs, matchedStores: new Set(validStores.map(s => s.store)).size } }
    );
    fixedCanonicals++;
    console.log(`  FIXED ${doc._id}: removed ${outliers.length} store(s), ${validStores.length} remain`);
  }
}

console.log(`\nDone. Removed ${removedStores} stores from ${fixedCanonicals} products, deleted ${deletedCanonicals} products.`);
await mongoose.disconnect();
process.exit(0);
