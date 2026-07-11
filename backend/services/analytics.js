import CanonicalProduct from "../models/CanonicalProduct.js";
import PriceHistory from "../models/PriceHistory.js";

export async function getTopRises(limit = 10) {
  const recentPriceIncreases = await PriceHistory.aggregate([
    { $match: { changeType: "increase" } },
    { $sort: { changePercentage: -1 } },
    { $group: { _id: "$productId", storeName: { $first: "$storeName" }, changePercentage: { $first: "$changePercentage" } } },
    { $limit: limit },
  ]);
  if (recentPriceIncreases.length === 0) return [];
  const productIds = recentPriceIncreases.map(r => r._id);
  const products = await CanonicalProduct.find({ _id: { $in: productIds } }).lean();
  const productMap = {};
  for (const p of products) productMap[p._id.toString()] = p;
  return recentPriceIncreases.map(r => ({
    name: productMap[r._id.toString()]?.normalizedTitle || "Unknown",
    store: r.storeName,
    priceChange: r.changePercentage,
  })).filter(r => r.name !== "Unknown");
}

export async function getTopDrops(limit = 10) {
  const recentPriceDrops = await PriceHistory.aggregate([
    { $match: { changeType: "decrease" } },
    { $sort: { changePercentage: -1 } },
    { $group: { _id: "$productId", storeName: { $first: "$storeName" }, changePercentage: { $first: "$changePercentage" } } },
    { $limit: limit },
  ]);
  if (recentPriceDrops.length === 0) return [];
  const productIds = recentPriceDrops.map(r => r._id);
  const products = await CanonicalProduct.find({ _id: { $in: productIds } }).lean();
  const productMap = {};
  for (const p of products) productMap[p._id.toString()] = p;
  return recentPriceDrops.map(r => ({
    name: productMap[r._id.toString()]?.normalizedTitle || "Unknown",
    store: r.storeName,
    priceChange: -Math.abs(r.changePercentage),
  })).filter(r => r.name !== "Unknown");
}

export async function getAvgByCategory() {
  return CanonicalProduct.aggregate([
    { $match: { cheapestPrice: { $gt: 0 } } },
    {
      $group: {
        _id: "$category",
        avgPrice: { $avg: "$cheapestPrice" },
        minPrice: { $min: "$cheapestPrice" },
        maxPrice: { $max: "$cheapestPrice" },
        count: { $sum: 1 },
      },
    },
    { $sort: { avgPrice: -1 } },
    {
      $project: {
        category: "$_id",
        avgPrice: { $round: ["$avgPrice", 2] },
        minPrice: { $round: ["$minPrice", 2] },
        maxPrice: { $round: ["$maxPrice", 2] },
        count: 1,
        _id: 0,
      },
    },
  ]);
}

export async function getStoreBreakdown() {
  return CanonicalProduct.aggregate([
    { $unwind: "$stores" },
    { $match: { "stores.currentPrice": { $gt: 0 } } },
    {
      $group: {
        _id: "$stores.store",
        count: { $sum: 1 },
        avgPrice: { $avg: "$stores.currentPrice" },
      },
    },
    {
      $project: {
        store: "$_id",
        count: 1,
        avgPrice: { $round: ["$avgPrice", 0] },
        _id: 0,
      },
    },
  ]);
}

export async function getPriceTrends(days = 30) {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const trends = await PriceHistory.aggregate([
    { $match: { detectedAt: { $gte: since }, changeType: { $ne: "unchanged" } } },
    {
      $group: {
        _id: {
          date: { $dateToString: { format: "%Y-%m-%d", date: "$detectedAt" } },
          changeType: "$changeType",
        },
        count: { $sum: 1 },
        avgChange: { $avg: "$changePercentage" },
        totalAmount: { $sum: "$changeAmount" },
      },
    },
    { $sort: { "_id.date": 1 } },
    {
      $group: {
        _id: "$_id.date",
        changes: {
          $push: {
            type: "$_id.changeType",
            count: "$count",
            avgChange: { $round: ["$avgChange", 2] },
            totalAmount: { $round: ["$totalAmount", 2] },
          },
        },
        totalChanges: { $sum: "$count" },
      },
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        date: "$_id",
        changes: 1,
        totalChanges: 1,
        _id: 0,
      },
    },
  ]);

  const mostVolatile = await PriceHistory.aggregate([
    { $match: { detectedAt: { $gte: since }, changeType: { $ne: "unchanged" } } },
    {
      $group: {
        _id: "$storeName",
        totalChanges: { $sum: 1 },
        avgChangePercent: { $avg: { $abs: "$changePercentage" } },
        totalUp: {
          $sum: { $cond: [{ $eq: ["$changeType", "increase"] }, 1, 0] },
        },
        totalDown: {
          $sum: { $cond: [{ $eq: ["$changeType", "decrease"] }, 1, 0] },
        },
        netAmount: { $sum: "$changeAmount" },
      },
    },
    {
      $project: {
        store: "$_id",
        totalChanges: 1,
        avgChangePercent: { $round: ["$avgChangePercent", 2] },
        totalUp: 1,
        totalDown: 1,
        netAmount: { $round: ["$netAmount", 2] },
        _id: 0,
      },
    },
    { $sort: { totalChanges: -1 } },
  ]);

  return { trends, mostVolatile };
}

export async function getCrossStoreSavings() {
  const products = await CanonicalProduct.find({ matchedStores: { $gte: 2 } }).lean();

  const crossStoreSavings = [];
  for (const p of products) {
    const stores = (p.stores || []).filter(s => s.currentPrice > 0);
    if (stores.length < 2) continue;

    const sorted = [...stores].sort((a, b) => a.currentPrice - b.currentPrice);
    const cheapest = sorted[0];

    crossStoreSavings.push({
      productName: p.normalizedTitle || "Unknown",
      category: p.category,
      image: cheapest.image || "",
      bestDeal: {
        store: cheapest.store,
        price: cheapest.currentPrice,
        url: cheapest.url,
      },
      otherOptions: sorted.slice(1).map((s) => ({
        store: s.store,
        price: s.currentPrice,
        url: s.url,
        extraPercent: Math.round(((s.currentPrice - cheapest.currentPrice) / cheapest.currentPrice) * 100),
        extraAmount: s.currentPrice - cheapest.currentPrice,
      })),
      maxSavingsPercent: Math.round(
        ((sorted[sorted.length - 1].currentPrice - cheapest.currentPrice) / cheapest.currentPrice) * 100
      ),
    });
  }

  return crossStoreSavings.sort((a, b) => b.maxSavingsPercent - a.maxSavingsPercent);
}
