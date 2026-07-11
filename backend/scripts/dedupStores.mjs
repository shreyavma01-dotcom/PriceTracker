import mongoose from "mongoose";
import CanonicalProduct from "../models/CanonicalProduct.js";

async function dedupAllCanonicals() {
  await mongoose.connect("mongodb://127.0.0.1:27017/price_tracker");

  const all = await CanonicalProduct.find({}).lean();
  let changed = 0;
  let removedDups = 0;

  for (const doc of all) {
    const stores = doc.stores || [];
    if (stores.length === 0) continue;

    const originalCount = stores.length;

    // Group by store, keep latest (last wins)
    const storeMap = new Map();
    for (const s of stores) {
      if (!s.store) continue;
      storeMap.set(s.store, s);
    }

    const deduped = Array.from(storeMap.values());
    const uniqueCount = new Set(stores.map(s => s.store)).size;

    // Check if anything changed
    const prices = deduped
      .map(s => s.currentPrice)
      .filter(p => Number.isFinite(p) && p > 0);
    const minPrice = prices.length ? Math.min(...prices) : 0;
    const cheapestStore = prices.length
      ? deduped.find(s => s.currentPrice === minPrice)?.store || ""
      : "";

    if (
      originalCount !== deduped.length ||
      doc.cheapestPrice !== minPrice ||
      doc.cheapestStore !== cheapestStore ||
      doc.matchedStores !== uniqueCount
    ) {
      await CanonicalProduct.updateOne(
        { _id: doc._id },
        {
          $set: {
            stores: deduped,
            cheapestPrice: minPrice,
            cheapestStore,
            matchedStores: uniqueCount,
          },
        }
      );
      changed++;
      removedDups += originalCount - deduped.length;
    }
  }

  const total = await CanonicalProduct.countDocuments({});
  console.log(`Total canonicals: ${total}`);
  console.log(`Changed: ${changed}`);
  console.log(`Duplicate entries removed: ${removedDups}`);

  await mongoose.disconnect();
}

dedupAllCanonicals().catch(err => {
  console.error("Migration failed:", err);
  process.exit(1);
});
