import CanonicalProduct from "../../models/CanonicalProduct.js";
import PriceHistory from "../../models/PriceHistory.js";
import { info } from "./Logger.js";

export async function updatePriceHistory(canonicalProductId, storeData) {
  if (!canonicalProductId || !storeData) return;

  const stores = Array.isArray(storeData) ? storeData : [storeData];

  for (const store of stores) {
    const canonical = await CanonicalProduct.findById(canonicalProductId).lean();
    if (!canonical) continue;

    const storeEntry = canonical.stores.find(s => s.store === store.store);
    if (!storeEntry) continue;

    const newPrice = store.currentPrice ?? store.price ?? storeEntry.currentPrice;
    const oldPrice = storeEntry.currentPrice;

    if (!newPrice || newPrice <= 0) continue;
    if (oldPrice !== newPrice) {
      const changeAmount = newPrice - oldPrice;
      const changePercentage = oldPrice ? Math.round((Math.abs(changeAmount) / oldPrice) * 10000) / 100 : 0;
      const changeType = changeAmount < 0 ? "decrease" : changeAmount > 0 ? "increase" : "unchanged";

      await PriceHistory.create({
        productId: canonicalProductId,
        storeName: store.store,
        oldPrice,
        newPrice,
        changeAmount,
        changePercentage,
        changeType,
        sourceUrl: storeEntry.url || "",
        detectedAt: new Date(),
      });

      info("PRICE", `${canonical.canonicalName?.slice(0, 30)} @ ${store.store}: ${oldPrice} → ${newPrice}`);
    }
  }
}

export async function getPriceHistory(canonicalProductId, limit = 100) {
  return PriceHistory.find({ productId: canonicalProductId })
    .sort({ detectedAt: -1 })
    .limit(limit)
    .lean();
}

export async function getLatestPrice(canonicalProductId, store) {
  return PriceHistory.findOne({ productId: canonicalProductId, storeName: store })
    .sort({ detectedAt: -1 })
    .lean();
}
