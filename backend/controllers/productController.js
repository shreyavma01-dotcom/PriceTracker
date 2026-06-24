import Product from "../models/Products.js";
import PriceHistory from "../models/PriceHistory.js";

export async function getProducts(req, res) {
  try {
    const { search, category, store, page = 1, limit = 12, sort = "-lastChecked" } = req.query;
    const filter = { isActive: true };

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { brand: { $regex: search, $options: "i" } },
        { category: { $regex: search, $options: "i" } },
      ];
    }
    if (category) filter.category = category;
    if (store) filter.store = store;

    const total = await Product.countDocuments(filter);
    const products = await Product.find(filter)
      .sort(sort)
      .skip((page - 1) * Number(limit))
      .limit(Number(limit))
      .lean();

    const categories = await Product.distinct("category", { isActive: true });
    const stores = await Product.distinct("store", { isActive: true });

    res.json({ products, total, page: Number(page), totalPages: Math.ceil(total / Number(limit)), categories, stores });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function getProductById(req, res) {
  try {
    const product = await Product.findById(req.params.id).lean();
    if (!product) return res.status(404).json({ error: "Product not found" });
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function getPriceHistory(req, res) {
  try {
    const history = await PriceHistory.find({ productId: req.params.id })
      .sort({ detectedAt: -1 })
      .limit(90)
      .lean();
    res.json(history.reverse());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function getPriceComparison(req, res) {
  try {
    const product = await Product.findById(req.params.id).lean();
    if (!product) return res.status(404).json({ error: "Product not found" });

    // Find products with the same match key across other stores
    const matchKey = getMatchKey(product.name, product.brand || "");
    const raw = matchKey
      ? await Product.find({
          _id: { $ne: product._id },
          isActive: true,
        })
          .lean()
          .then((all) => all.filter((p) => getMatchKey(p.name, p.brand || "") === matchKey))
      : [];

    // Deduplicate by store — keep cheapest per store, EXCLUDE current product's store
    const storeMap = {};
    for (const p of raw) {
      if (p.store === product.store) continue;
      if (
        !storeMap[p.store] ||
        p.currentPrice < storeMap[p.store].currentPrice
      ) {
        storeMap[p.store] = p;
      }
    }
    const alternatives = Object.values(storeMap);

    // Calculate best deal across all (including current product)
    const all = [product, ...alternatives];
    const cheapest = all.reduce((best, p) =>
      p.currentPrice < best.currentPrice ? p : best
    );
    const savings = all
      .filter((p) => p.currentPrice > cheapest.currentPrice)
      .map((p) => ({
        name: p.name,
        store: p.store,
        price: p.currentPrice,
        extraCost: p.currentPrice - cheapest.currentPrice,
        extraPercent: Math.round(
          ((p.currentPrice - cheapest.currentPrice) / p.currentPrice) * 100
        ),
        url: p.url,
        image: p.image,
        rating: p.rating,
      }))
      .sort((a, b) => a.extraCost - b.extraCost);

    const cheapestDeal = {
      name: cheapest.name,
      store: cheapest.store,
      price: cheapest.currentPrice,
      url: cheapest.url,
      image: cheapest.image,
      rating: cheapest.rating,
    };

    res.json({ product, alternatives, cheapestDeal, savings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function getSavingsOpportunities(req, res) {
  try {
    const { limit = 20 } = req.query;

    // Top price drops
    const topDrops = await Product.find({
      priceChange: { $lt: 0 },
      isActive: true,
    })
      .sort({ priceChange: 1 })
      .limit(Number(limit))
      .lean();

    // Biggest absolute discounts (currentPrice < originalPrice)
    const biggestDiscounts = await Product.aggregate([
      { $match: { isActive: true, originalPrice: { $gt: 0 }, $expr: { $lt: ["$currentPrice", "$originalPrice"] } } },
      { $sort: { originalPrice: -1 } },
      { $limit: Number(limit) },
    ]);

    // Cheapest products across all stores
    const cheapest = await Product.find({ isActive: true })
      .sort({ currentPrice: 1 })
      .limit(Number(limit))
      .lean();

    res.json({ topDrops, biggestDiscounts, cheapest });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export function getMatchKey(name, brand = "") {
  let s = name.toLowerCase();

  // Remove store names
  s = s.replace(/\b(amazon(\.(in|com))?|flipkart|croma)\b/g, "");

  // Remove brand from name to prevent word variants
  if (brand) {
    s = s.replace(new RegExp(`\\b${brand.toLowerCase().replace(/[^a-z0-9]/g, "")}\\b`, "g"), "");
  }

  // Normalize capacity: "128 gb" -> "128gb"
  s = s.replace(/(\d+)\s*(gb|tb|mb)\b/g, "$1$2");

  // Extract capacity
  const capMatch = s.match(/\b(\d+(?:gb|tb|mb))\b/);
  const capacity = capMatch ? capMatch[1] : "";

  // Remove capacity and ALL other numbers (model numbers, years)
  s = s.replace(/\b\d+(?:gb|tb|mb)?\b/g, "");

  // Expanded noise words — specs, features, generic terms
  s = s.replace(
    /\b(the|a|an|for|with|and|by|of|in|on|at|to|new|latest|original|genuine|official|authorized|best|premium|ultra|class|series|type|model|memory|card|storage|drive|flash|usb|external|internal|portable|light|weight|slim|thin|fast|speed|high|plus|inch|inches|cm|mm|color|colour|black|white|blue|red|green|grey|gray|silver|gold|pink|purple|orange|brown|led|lcd|ips|fhd|uhd|qhd|wuxga|mini|micro|nano|super|hyper|turbo|max|elite|edition|version|gen|generation|built|wifi|wi-fi|bluetooth|bt|nfc|gps|4k|8k|fps|mp|mah|volt|watts|rgb|android|ios|windows|linux|chip|processor|cpu|gpu|graphics|display|screen|camera|battery|charger|charging|wireless|fast|quick|support|technology|tech|design|feature|function|button|touch|id|face|dual|triple|quad|single|multiple|smart|intelligent|connected|connectivity|network|sim|slot|tray|hybrid|standby|talk|time|hours|minutes|seconds|grade|condition|refurbished|renewed|used|open|box|pack|packaging|retail|sealed|warranty|guarantee|return|policy|shipping|delivery|dispatch|free|emi|cashback|offer|deal|save|discount|price|value|mrp|strike|rate|cost|rupee|rs)\b/g,
    ""
  );

  // Remove special chars, normalize whitespace
  s = s.replace(/[^a-z\s]/g, " ");
  s = s.replace(/\s+/g, " ").trim();

  // Take first 3 meaningful words (3+ chars)
  const words = s
    .split(" ")
    .filter((w) => w.length >= 3)
    .slice(0, 3)
    .sort();

  const keyParts = [];
  if (brand) keyParts.push(brand.toLowerCase().replace(/[^a-z0-9]/g, ""));
  if (capacity) keyParts.push(capacity);
  keyParts.push(...words);

  return keyParts.join("_") || name.toLowerCase().slice(0, 30);
}

export async function getProductGroups(req, res) {
  try {
    const { search, category, store } = req.query;
    const filter = { isActive: true };
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { brand: { $regex: search, $options: "i" } },
        { category: { $regex: search, $options: "i" } },
      ];
    }
    if (category) filter.category = category;
    if (store) filter.store = store;

    const products = await Product.find(filter).lean();

    // Group by normalized match key
    const rawGroups = {};
    for (const p of products) {
      const key = getMatchKey(p.name, p.brand || "");
      if (!rawGroups[key]) rawGroups[key] = [];
      rawGroups[key].push(p);
    }

    // Process each group: deduplicate by store (cheapest per store)
    const groups = Object.entries(rawGroups)
      .map(([key, items]) => {
        const storeMap = {};
        for (const item of items) {
          if (
            !storeMap[item.store] ||
            item.currentPrice < storeMap[item.store].currentPrice
          ) {
            storeMap[item.store] = item;
          }
        }
        const storeItems = Object.values(storeMap);

        const hasComparisons = storeItems.length >= 2;
        const sorted = [...storeItems].sort(
          (a, b) => a.currentPrice - b.currentPrice
        );
        const best = sorted[0];
        const worst = sorted[sorted.length - 1];
        const savings = hasComparisons
          ? worst.currentPrice - best.currentPrice
          : 0;
        const savingsPercent =
          hasComparisons && worst.currentPrice > 0
            ? Math.round((savings / worst.currentPrice) * 100)
            : 0;

        return {
          key,
          items: storeItems,
          best,
          worst,
          stores: [...new Set(storeItems.map((i) => i.store))],
          storeCount: storeItems.length,
          hasComparisons,
          savings,
          savingsPercent,
        };
      });

    res.json({ groups });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function recategorizeProducts(req, res) {
  if (req.user?.role !== "admin") return res.status(403).json({ error: "Admin only" })
  try {
    const { deriveCategory, deriveBrand } = await import("../services/scraper.js")
    const products = await Product.find({ isActive: true })
    let catUpdated = 0
    let brandUpdated = 0
    for (const product of products) {
      let changed = false
      const newCat = deriveCategory(product.name)
      if (newCat !== product.category) {
        product.category = newCat
        catUpdated++
        changed = true
      }
      const newBrand = deriveBrand(product.name)
      if (newBrand && newBrand !== product.brand) {
        product.brand = newBrand
        brandUpdated++
        changed = true
      }
      if (changed) await product.save()
    }
    res.json({
      message: `Recategorized ${catUpdated} categories, ${brandUpdated} brands of ${products.length} products`,
      catUpdated, brandUpdated, total: products.length,
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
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
      {
        $lookup: {
          from: "products",
          localField: "productId",
          foreignField: "_id",
          as: "product",
        },
      },
      { $unwind: { path: "$product", preserveNullAndEmptyArrays: true } },
      { $match: { "product.isActive": true } },
      {
        $project: {
          productId: 1,
          storeName: 1,
          oldPrice: 1,
          newPrice: 1,
          changeAmount: 1,
          changePercentage: 1,
          changeType: 1,
          detectedAt: 1,
          productName: "$product.name",
          productImage: "$product.image",
          productUrl: "$product.url",
          category: "$product.category",
        },
      },
      { $sort: { detectedAt: -1 } },
    ];

    const events = await PriceHistory.aggregate(pipeline);

    const summary = {
      totalChanges: events.length,
      increases: events.filter((e) => e.changeType === "increase").length,
      decreases: events.filter((e) => e.changeType === "decrease").length,
      unchanged: events.filter((e) => e.changeType === "unchanged").length,
      avgChangePercent: events.length
        ? events.reduce((s, e) => s + Math.abs(e.changePercentage || 0), 0) / events.length
        : 0,
    };

    res.json({ events, summary });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
