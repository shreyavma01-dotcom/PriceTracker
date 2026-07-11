import CanonicalProduct from "../models/CanonicalProduct.js";
import PriceHistory from "../models/PriceHistory.js";
import { getSimilarProducts as getSimProducts } from "../services/similarityEngine.js";


export async function getProducts(req, res) {
  try {
    const { search, category, store, brand, minPrice, maxPrice, sort, minDiscount, minRating, page = 1, limit = 12 } = req.query;

    // Build base filter
    const match = {};
    if (search) {
      match.$or = [
        { normalizedTitle: { $regex: search, $options: "i" } },
        { brand: { $regex: search, $options: "i" } },
        { category: { $regex: search, $options: "i" } },
        { modelNumber: { $regex: search, $options: "i" } },
      ];
    }
    if (category) match.category = category;
    if (store) match["stores.store"] = store;
    if (brand) {
      const brands = brand.split(",").map(b => b.trim()).filter(Boolean);
      if (brands.length) match.brand = { $in: brands };
    }
    if (minPrice || maxPrice) {
      match.cheapestPrice = {};
      if (minPrice) match.cheapestPrice.$gte = Number(minPrice);
      if (maxPrice) match.cheapestPrice.$lte = Number(maxPrice);
    }

    // Aggregation pipeline with computed discount/rating fields
    const pipeline = [{ $match: match }];

    pipeline.push({
      $addFields: {
        maxDiscount: {
          $max: {
            $map: {
              input: "$stores",
              as: "s",
              in: {
                $cond: [
                  { $gt: ["$$s.originalPrice", 0] },
                  { $divide: [{ $subtract: ["$$s.originalPrice", "$$s.currentPrice"] }, "$$s.originalPrice"] },
                  0,
                ],
              },
            },
          },
        },
        avgRating: { $avg: "$stores.rating" },
      },
    });

    if (minDiscount) {
      pipeline.push({ $match: { maxDiscount: { $gte: Number(minDiscount) / 100 } } });
    }
    if (minRating) {
      pipeline.push({ $match: { avgRating: { $gte: Number(minRating) } } });
    }

    // Count total matching documents
    const countResult = await CanonicalProduct.aggregate([...pipeline, { $count: "total" }]);
    const total = countResult[0]?.total || 0;

    // Sort
    const sortMap = {
      price_asc: { cheapestPrice: 1 },
      price_desc: { cheapestPrice: -1 },
      discount: { maxDiscount: -1, cheapestPrice: 1 },
      rating: { avgRating: -1, cheapestPrice: 1 },
    };
    const sortObj = sortMap[sort] || { matchedStores: -1, cheapestPrice: 1 };
    pipeline.push({ $sort: sortObj });
    pipeline.push({ $skip: (Number(page) - 1) * Number(limit) });
    pipeline.push({ $limit: Number(limit) });

    const canonicals = await CanonicalProduct.aggregate(pipeline);

    const categories = await CanonicalProduct.distinct("category");
    const stores = await CanonicalProduct.distinct("stores.store");
    const brands = await CanonicalProduct.distinct("brand");

    const products = canonicals.map(c => ({
      _id: c._id,
      name: c.normalizedTitle,
      brand: c.brand,
      category: c.category,
      modelNumber: c.modelNumber,
      currentPrice: c.cheapestPrice,
      originalPrice: Math.max(...(c.stores.map(s => s.originalPrice || s.currentPrice))),
      cheapestStore: c.cheapestStore,
      storeCount: c.matchedStores,
      stores: c.stores,
      image: c.stores.find(s => s.image)?.image || "",
      specifications: c.specifications,
      ...(c.specifications || {}),
      priceChange: 0,
      lastChecked: c.updatedAt,
    }));

    res.json({ products, total, page: Number(page), totalPages: Math.ceil(total / Number(limit)), categories, stores, brands });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function getProductById(req, res) {
  try {
    const product = await CanonicalProduct.findById(req.params.id).lean();
    if (!product) return res.status(404).json({ error: "Product not found" });
    res.json({
      _id: product._id,
      name: product.normalizedTitle,
      brand: product.brand,
      category: product.category,
      modelNumber: product.modelNumber,
      currentPrice: product.cheapestPrice,
      cheapestStore: product.cheapestStore,
      storeCount: product.matchedStores,
      stores: product.stores,
      specifications: product.specifications,
      ...(product.specifications || {}),
      image: product.stores.find(s => s.image)?.image || "",
      inStock: product.stores.some(s => s.availability),
      updatedAt: product.updatedAt,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function getPriceHistory(req, res) {
  try {
    const history = await PriceHistory.find({ productId: req.params.id }).sort({ detectedAt: -1 }).limit(90).lean();
    res.json(history.reverse());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function getSavingsOpportunities(req, res) {
  try {
    const { limit = 20 } = req.query;
    const topDrops = await CanonicalProduct.find({})
      .sort({ cheapestPrice: 1 })
      .limit(Number(limit))
      .lean();
    const biggestDiscounts = topDrops.filter(c => c.stores.some(s => (s.originalPrice || 0) > s.currentPrice));
    const cheapest = topDrops;

    const formattedDrops = topDrops.map(c => ({
      _id: c._id,
      name: c.normalizedTitle,
      brand: c.brand,
      category: c.category,
      currentPrice: c.cheapestPrice,
      cheapestStore: c.cheapestStore,
      storeCount: c.matchedStores,
      stores: c.stores,
      priceChange: c.stores.reduce((min, s) => {
        const diff = ((s.originalPrice || s.currentPrice) - s.currentPrice);
        return Math.min(min, diff);
      }, 0),
    }));

    res.json({
      topDrops: formattedDrops.filter(d => d.priceChange < 0).slice(0, Number(limit)),
      biggestDiscounts: biggestDiscounts.slice(0, Number(limit)),
      cheapest: formattedDrops.slice(0, Number(limit)),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function getPriceChangeEvents(req, res) {
  try {
    const { days = 7, limit = 50 } = req.query;
    const since = new Date();
    since.setDate(since.getDate() - Number(days));
    const pipeline = [
      { $match: { detectedAt: { $gte: since } } },
      { $sort: { detectedAt: -1 } },
      { $limit: Number(limit) },
      { $lookup: { from: "canonicalproducts", localField: "productId", foreignField: "_id", as: "product" } },
      { $unwind: { path: "$product", preserveNullAndEmptyArrays: true } },
      { $project: {
        productId: 1, storeName: 1, oldPrice: 1, newPrice: 1, changeAmount: 1,
        changePercentage: 1, changeType: 1, detectedAt: 1,
        productName: "$product.normalizedTitle",
        category: "$product.category",
      }},
      { $sort: { detectedAt: -1 } },
    ];
    const events = await PriceHistory.aggregate(pipeline);
    const summary = {
      totalChanges: events.length,
      increases: events.filter(e => e.changeType === "increase").length,
      decreases: events.filter(e => e.changeType === "decrease").length,
      unchanged: events.filter(e => e.changeType === "unchanged").length,
      avgChangePercent: events.length ? events.reduce((s, e) => s + Math.abs(e.changePercentage || 0), 0) / events.length : 0,
    };
    res.json({ events, summary });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function getLiveComparison(req, res) {
  try {
    const product = await CanonicalProduct.findById(req.params.id).lean();
    if (!product) return res.status(404).json({ error: "Product not found" });

    const matches = product.stores
      .filter(s => s.store !== undefined)
      .map(s => ({
        _id: s.productId || product._id,
        name: product.normalizedTitle,
        store: s.store,
        currentPrice: s.currentPrice,
        originalPrice: s.originalPrice || s.currentPrice,
        discount: s.discount || 0,
        url: s.url,
        image: s.image || "",
        rating: s.rating || 0,
        reviewCount: s.reviews || 0,
        inStock: s.availability,
        seller: s.seller || "",

        delivery: s.delivery || "",
        lastUpdated: s.lastUpdated,
        matchMethod: "canonical",
        matchConfidence: 100,
      }));

    // Deduplicate — exclude the store already shown in comparison.product
    const cheapestOffer = product.stores.find(s => s.store === product.cheapestStore);
    const uniqueMatches = matches.filter(m => m.store !== cheapestOffer?.store);

    const bestPrice = Math.min(...uniqueMatches.map(m => m.currentPrice).concat(cheapestOffer?.currentPrice || 0));
    const highestPrice = Math.max(...uniqueMatches.map(m => m.currentPrice).concat(cheapestOffer?.currentPrice || 0));
    const cheapestStore = cheapestOffer?.store || "";

    const productSpecs = product.specifications || {};
    res.json({
      product: {
        _id: product._id,
        name: product.normalizedTitle,
        brand: product.brand,
        category: product.category,
        modelNumber: product.modelNumber,
        currentPrice: product.cheapestPrice,
        originalPrice: cheapestOffer?.originalPrice || product.cheapestPrice,
        cheapestStore: product.cheapestStore,
        storeCount: product.matchedStores,
        specifications: product.specifications,
        ...productSpecs,
        store: cheapestOffer?.store || product.cheapestStore,
        url: cheapestOffer?.url || "",
        image: cheapestOffer?.image || "",
        rating: cheapestOffer?.rating || 0,
        reviewCount: cheapestOffer?.reviews || 0,
        inStock: cheapestOffer?.availability ?? true,
        seller: cheapestOffer?.seller || "",
        delivery: cheapestOffer?.delivery || "",
      },
      matches: uniqueMatches,
      matchDetails: {
        method: "canonical",
        confidence: 100,
        matched: matches.length,
        unmatched: 0,
      },
      priceComparison: {
        bestPrice,
        highestPrice,
        cheapestStore,
        maximumSavings: highestPrice - bestPrice,
        storeCount: matches.length,
        hasCrossStoreMatch: matches.length > 1 && new Set(matches.map(m => m.store)).size > 1,
      },
    });
  } catch (err) {
    console.error("[LiveComparison] Error:", err);
    res.status(500).json({ error: "Comparison failed", details: err.message });
  }
}

export async function getSimilarProducts(req, res) {
  try {
    const products = await getSimProducts(req.params.id, req.query.limit);
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function cleanFalseMatches(req, res) {
  try {
    const CanonicalProduct = (await import("../models/CanonicalProduct.js")).default;
    const allDocs = await CanonicalProduct.find({}).lean();
    let removed = 0, fixed = 0, deleted = 0;
    const MARKETING_WORDS = /\b(gaming laptop|best seller|latest|new|2024|2025|2026|offer|sale|online|free delivery|discount|special|premium|limited edition|thin and light|ultrabook|notebook|copilot|ai pc|intel powered|mso|office|business|professional|daily use|black|white|grey|silver|blue|space gray|starlight|midnight)\b/gi;

    function norm(s) {
      return (s || "").toLowerCase().replace(MARKETING_WORDS, "").replace(/[^a-z0-9]/g, "").trim();
    }

    function levenshteinSim(a, b) {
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

    for (const doc of allDocs) {
      const stores = doc.stores || [];
      if (stores.length < 2) continue;

      const named = stores.filter(s => s.name && s.name.length > 5);
      if (named.length < 2) continue;

      const scores = {};
      for (const s of named) scores[s.store] = { valid: 0, total: 0 };

      for (let i = 0; i < named.length; i++) {
        for (let j = i + 1; j < named.length; j++) {
          const sim = levenshteinSim(norm(named[i].name), norm(named[j].name));
          if (sim >= 0.4) { scores[named[i].store].valid++; scores[named[j].store].valid++; }
          scores[named[i].store].total++;
          scores[named[j].store].total++;
        }
      }

      const maxValid = Math.max(...Object.values(scores).map(s => s.valid));
      const outliers = Object.entries(scores).filter(([, s]) => s.total > 0 && s.valid < Math.max(1, maxValid * 0.5)).map(([store]) => store);
      if (outliers.length === 0) continue;

      const validStores = stores.filter(s => !outliers.includes(s.store));
      removed += outliers.length;

      if (validStores.length < 2) {
        await CanonicalProduct.findByIdAndDelete(doc._id);
        deleted++;
      } else {
        const prices = validStores.map(s => s.currentPrice).filter(p => Number.isFinite(p) && p > 0);
        await CanonicalProduct.findByIdAndUpdate(doc._id, {
          $set: {
            stores: validStores,
            cheapestPrice: prices.length ? Math.min(...prices) : 0,
            cheapestStore: prices.length ? validStores.find(s => s.currentPrice === Math.min(...prices))?.store || "" : "",
            matchedStores: new Set(validStores.map(s => s.store)).size,
          }
        });
        fixed++;
      }
    }

    res.json({ removed, fixed, deleted, remaining: allDocs.length - deleted });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}



