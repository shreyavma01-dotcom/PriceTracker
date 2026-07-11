import mongoose from "mongoose";
import CanonicalProduct from "../models/CanonicalProduct.js";
import PriceHistory from "../models/PriceHistory.js";
import StagingProduct from "../lib/scrapers/pipeline/StagingProduct.js";
import { matchPair, generateCandidates } from "../lib/scrapers/pipeline/DeterministicMatcher.js";
import { createCanonicalFromGroup } from "../lib/scrapers/pipeline/CanonicalCreator.js";
import { info } from "../lib/scrapers/Logger.js";

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/price_tracker";

async function main() {
  await mongoose.connect(MONGODB_URI);
  console.log("Laptop repair script\n");

  // Phase 1: Find all laptop canonical products
  const laptops = await CanonicalProduct.find({
    category: { $regex: /^laptops$/i }
  }).lean();
  console.log(`Found ${laptops.length} laptop CanonicalProducts\n`);

  for (const lp of laptops) {
    const stores = lp.stores || [];
    const storeNames = stores.map(s => s.store).join(", ");
    const title = (lp.normalizedTitle || "").slice(0, 60);
    const model = lp.modelNumber || "(no model)";
    console.log(`  [${lp._id}] ${title}`);
    console.log(`    Model: ${model} | Stores: ${storeNames} | Specs: ${Object.keys(lp.specifications || {}).filter(k => lp.specifications[k]).length} fields`);
  }

  // Phase 2: Check for StagingProduct coverage
  const stagedLaptops = await StagingProduct.find({
    category: { $regex: /^laptops$/i }
  }).lean();
  console.log(`\n${stagedLaptops.length} laptop StagingProducts available`);

  // Phase 3: If we have staging products, re-run matching on them
  if (stagedLaptops.length >= 2) {
    console.log("\nRe-running matching on staged laptops...");
    const candidates = generateCandidates(stagedLaptops);
    console.log(`Generated ${candidates.length} candidate pairs`);

    const usedIds = new Set();
    const matchedGroups = [];

    for (const pair of candidates) {
      if (usedIds.has(pair.a._id.toString()) || usedIds.has(pair.b._id.toString())) continue;
      const result = matchPair(pair.a, pair.b);
      if (result.match) {
        console.log(`  MATCH: ${result.reason}`);
        console.log(`    ${pair.a.store}: ${(pair.a.title || "").slice(0, 50)}`);
        console.log(`    ${pair.b.store}: ${(pair.b.title || "").slice(0, 50)}`);
        console.log(`    ${result.detail}`);
        matchedGroups.push([pair.a, pair.b]);
        usedIds.add(pair.a._id.toString());
        usedIds.add(pair.b._id.toString());
      } else {
        console.log(`  REJECT: ${result.reason} | ${result.detail}`);
        console.log(`    ${(pair.a.title || "").slice(0, 40)} vs ${(pair.b.title || "").slice(0, 40)}`);
      }
    }

    // Extend groups with additional stores
    const extendedGroups = [];
    for (const group of matchedGroups) {
      const existingStores = new Set(group.map(p => p.store));
      const remaining = stagedLaptops.filter(p => !usedIds.has(p._id.toString()) && !existingStores.has(p.store));
      let extended = [...group];
      for (const candidate of remaining) {
        if (existingStores.has(candidate.store)) continue;
        const result = matchPair(extended[0], candidate);
        if (result.match) {
          extended.push(candidate);
          existingStores.add(candidate.store);
          usedIds.add(candidate._id.toString());
          console.log(`  Extended: added ${candidate.store}`);
        }
      }
      extendedGroups.push(extended);
    }

    console.log(`\n${extendedGroups.length} matched groups`);

    // Phase 4: Delete old laptop canonicals and create new ones
    if (extendedGroups.length > 0) {
      console.log("\nDeleting old laptop CanonicalProducts and PriceHistory...");
      const oldCount = await CanonicalProduct.countDocuments({ category: /^laptops$/i });
      const oldPH = await PriceHistory.countDocuments();
      
      // Find all laptop canonical IDs to delete their price history
      const laptopIds = (await CanonicalProduct.find({ category: /^laptops$/i }).select("_id").lean()).map(p => p._id);
      await PriceHistory.deleteMany({ productId: { $in: laptopIds } });
      await CanonicalProduct.deleteMany({ category: /^laptops$/i });
      console.log(`Deleted ${oldCount} CanonicalProducts and associated PriceHistory`);

      console.log("\nCreating new canonical products...");
      let created = 0;
      for (const group of extendedGroups) {
        if (group.length < 2) continue;
        const canonical = await createCanonicalFromGroup(group);
        if (canonical) {
          created++;
          for (const product of group) {
            await StagingProduct.findOneAndUpdate(
              { _id: product._id },
              { $set: { matched: true, canonicalProductId: canonical._id, matchGroupKey: canonical.canonicalName } }
            );
          }
          const storeList = group.map(p => p.store).join(", ");
          console.log(`  Created: ${canonical.canonicalName.slice(0, 50)} (${storeList})`);
        }
      }
      console.log(`\nCreated ${created} new laptop canonical products`);
    } else {
      console.log("\nNo matched groups found. Staging products may need detail extraction.");
      console.log("Run the scraper to populate staging products with attributes.");
    }
  } else {
    console.log("\nNot enough staging products to re-match.");
    console.log("Run the scraper first to populate StagingProduct collection.");
    console.log("The scraper will use the new matching rules automatically.");
  }

  await mongoose.disconnect();
  console.log("\nDone.");
}

main().catch(err => { console.error(err); process.exit(1); });
