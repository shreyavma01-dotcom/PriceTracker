import mongoose from "mongoose";
import { detectVariant } from "../lib/scrapers/KeywordManager.js";
import {
  normalizeModelNumber,
  normalizeColor,
  normalizeStorage,
  normalizeRAM,
  normalizeCapacity,
} from "../lib/scrapers/pipeline/Normalizer.js";

await mongoose.connect("mongodb://127.0.0.1:27017/price_tracker");

const db = mongoose.connection.db;
const canonicals = await db.collection("canonicalproducts").find({}).toArray();
console.log(`Checking ${canonicals.length} canonical products...`);

let totalIncorrect = 0;
let totalRemoved = 0;
let totalDeleted = 0;
let totalFixed = 0;
let totalVerified = 0;

function extractBrand(name) {
  if (!name) return "";
  const s = name.trim();
  const known = ["apple", "samsung", "xiaomi", "realme", "oneplus", "oppo", "vivo", "nothing", "google", "motorola", "huawei", "honor", "nokia", "sony", "lg", "panasonic", "haier", "sansui", "whirlpool", "ifb", "bosch", "simens", "tcl", "mi", "redmi", "poco", "infinix", "tecno", "asus", "dell", "hp", "lenovo", "acer", "msi", "razer", "huawei", "godrej", "voltas", "carrier", "hitachi", "blue star", "daikin", "mi", "realme", "oneplus", "dell", "hp", "lenovo"];
  const lower = s.toLowerCase();
  for (const b of known) {
    if (lower.startsWith(b)) return b.charAt(0).toUpperCase() + b.slice(1);
  }
  return "";
}

function diagnoseStore(doc, storeObj) {
  const issues = [];
  const name = (storeObj.name || "").trim();
  if (!name) return ["No name"];

  // Check brand consistency
  const canonicalBrand = (doc.brand || "").toLowerCase();
  const storeBrand = extractBrand(name);
  if (canonicalBrand && storeBrand && storeBrand.toLowerCase() !== canonicalBrand) {
    issues.push("Brand mismatch: " + storeBrand + " != " + doc.brand);
  }

  // Check variant consistency
  const canonicalVariant = doc.canonicalVariant || "";
  const storeVariant = detectVariant(name, doc.category);
  if (canonicalVariant && storeVariant && storeVariant.toLowerCase() !== canonicalVariant.toLowerCase()) {
    issues.push("Variant mismatch: " + storeVariant + " != " + canonicalVariant);
  } else if (canonicalVariant && !storeVariant) {
    issues.push("Variant missing: expected " + canonicalVariant);
  } else if (!canonicalVariant && storeVariant) {
    issues.push("Unexpected variant: " + storeVariant);
  }

  // Check model number (from canonical spec vs store name)
  const canonicalModel = normalizeModelNumber(doc.specifications?.modelNumber || doc.modelNumber);
  if (canonicalModel) {
    const nameUpper = name.toUpperCase();
    const modelParts = canonicalModel.split(/[\s-_]+/).filter(Boolean);
    let foundModel = false;
    for (const part of modelParts) {
      if (part.length > 3 && nameUpper.includes(part)) {
        foundModel = true;
        break;
      }
    }
  }

  return issues;
}

for (const doc of canonicals) {
  const stores = doc.stores || [];
  if (stores.length === 0) continue;

  // Determine the canonical variant from store names
  const variants = new Set();
  for (const s of stores) {
    const v = detectVariant(s.name || "", doc.category);
    if (v) variants.add(v);
  }
  const majorityVariant = variants.size === 1 ? [...variants][0] : "";

  // Check each store
  const validStores = [];
  let hadIssue = false;

  for (const storeObj of stores) {
    const issues = diagnoseStore(doc, storeObj);
    if (issues.length > 0) {
      const namePreview = (storeObj.name || "").substring(0, 60);
      console.log(`  [${doc._id}] ${storeObj.store}: "${namePreview}"`);
      for (const issue of issues) {
        console.log(`         ${issue}`);
      }
      totalIncorrect++;
      hadIssue = true;
    } else {
      validStores.push(storeObj);
    }
  }

  if (hadIssue) {
    if (validStores.length < 2) {
      await db.collection("canonicalproducts").deleteOne({ _id: doc._id });
      console.log(`  DELETE ${doc._id}: only ${validStores.length} valid store(s) remain`);
      totalDeleted++;
    } else {
      const removedCount = stores.length - validStores.length;
      const prices = validStores.map(s => s.currentPrice).filter(p => Number.isFinite(p) && p > 0);
      const minPrice = prices.length ? Math.min(...prices) : 0;
      const cheapestStore = prices.length ? validStores.find(s => s.currentPrice === minPrice)?.store || "" : "";
      await db.collection("canonicalproducts").updateOne(
        { _id: doc._id },
        {
          $set: {
            stores: validStores,
            cheapestPrice: minPrice,
            cheapestStore,
            matchedStores: new Set(validStores.map(s => s.store)).size,
          },
        }
      );
      console.log(`  FIXED ${doc._id}: removed ${removedCount} store(s), ${validStores.length} remain`);
      totalFixed++;
    }
    totalRemoved += stores.length - validStores.length;
  } else {
    totalVerified++;
  }
}

console.log(`\n=== Final Report ===`);
console.log(`Total canonicals scanned: ${canonicals.length}`);
console.log(`Fully verified (no issues): ${totalVerified}`);
console.log(`Fixed (wrong stores removed): ${totalFixed}`);
console.log(`Deleted (too few stores left): ${totalDeleted}`);
console.log(`Total incorrect store entries removed: ${totalRemoved}`);
console.log(`Total incorrect store entries found: ${totalIncorrect}`);

await mongoose.disconnect();
process.exit(0);
