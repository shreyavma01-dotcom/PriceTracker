import Product from "../models/Products.js";
import PriceHistory from "../models/PriceHistory.js";

export async function getTopRises(limit = 10) {
  return Product.find({ priceChange: { $gt: 0 }, isActive: true })
    .sort({ priceChange: -1 })
    .limit(limit)
    .lean();
}

export async function getTopDrops(limit = 10) {
  return Product.find({ priceChange: { $lt: 0 }, isActive: true })
    .sort({ priceChange: 1 })
    .limit(limit)
    .lean();
}

export async function getAvgByCategory() {
  return Product.aggregate([
    { $match: { isActive: true } },
    {
      $group: {
        _id: "$category",
        avgPrice: { $avg: "$currentPrice" },
        minPrice: { $min: "$currentPrice" },
        maxPrice: { $max: "$currentPrice" },
        count: { $sum: 1 },
        avgRating: { $avg: { $ifNull: ["$rating", null] } },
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
        avgRating: { $round: [{ $ifNull: ["$avgRating", 0] }, 1] },
        _id: 0,
      },
    },
  ]);
}

export async function getStoreBreakdown() {
  return Product.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: "$store", count: { $sum: 1 }, avgPrice: { $avg: "$currentPrice" } } },
    { $project: { store: "$_id", count: 1, avgPrice: { $round: ["$avgPrice", 0] }, _id: 0 } },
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
    { $project: { store: "$_id", totalChanges: 1, avgChangePercent: { $round: ["$avgChangePercent", 2] }, totalUp: 1, totalDown: 1, netAmount: { $round: ["$netAmount", 2] }, _id: 0 } },
    { $sort: { totalChanges: -1 } },
  ]);

  return { trends, mostVolatile };
}

export async function getCrossStoreSavings() {
  // Find groups of similar products across stores and calculate savings
  const products = await Product.find({ isActive: true }).lean();

  const nameMap = {};
  for (const p of products) {
    const key = p.name
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .split(/\s+/)
      .filter((w) => w.length > 3)
      .slice(0, 4)
      .sort()
      .join(" ");

    if (!nameMap[key]) nameMap[key] = [];
    nameMap[key].push(p);
  }

  const crossStoreSavings = [];
  for (const key of Object.keys(nameMap)) {
    const group = nameMap[key];
    if (group.length < 2) continue;

    const uniqueStores = [...new Set(group.map((p) => p.store))];
    if (uniqueStores.length < 2) continue;

    const sorted = group.sort((a, b) => a.currentPrice - b.currentPrice);
    const cheapest = sorted[0];

    crossStoreSavings.push({
      productName: cheapest.name,
      category: cheapest.category,
      image: cheapest.image,
      bestDeal: {
        store: cheapest.store,
        price: cheapest.currentPrice,
        url: cheapest.url,
      },
      otherOptions: sorted.slice(1).map((p) => ({
        store: p.store,
        price: p.currentPrice,
        url: p.url,
        extraPercent: Math.round(
          ((p.currentPrice - cheapest.currentPrice) / cheapest.currentPrice) * 100
        ),
        extraAmount: p.currentPrice - cheapest.currentPrice,
      })),
      maxSavingsPercent: Math.round(
        ((sorted[sorted.length - 1].currentPrice - cheapest.currentPrice) /
          cheapest.currentPrice) *
          100
      ),
    });
  }

  return crossStoreSavings.sort(
    (a, b) => b.maxSavingsPercent - a.maxSavingsPercent
  );
}
