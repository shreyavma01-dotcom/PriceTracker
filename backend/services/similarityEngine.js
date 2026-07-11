import CanonicalProduct from "../models/CanonicalProduct.js";
import { extractComparisonAttributes } from "./comparison/attributeExtractor.js";
import { normalizeValue, extractNumeric, brandsMatch, numericTolerance } from "./comparison/helpers/index.js";

const SIMILARITY_RULES = {
  laptop: { weights: { brand: 20, series: 15, processor: 15, ram: 10, storage: 10, display: 10, modelNumber: 10, price: 10 } },
  notebook: { weights: { brand: 20, series: 15, processor: 15, ram: 10, storage: 10, display: 10, modelNumber: 10, price: 10 } },
  mobile: { weights: { brand: 20, model: 15, ram: 10, storage: 10, processor: 10, battery: 10, display: 10, price: 15 } },
  phone: { weights: { brand: 20, model: 15, ram: 10, storage: 10, processor: 10, battery: 10, display: 10, price: 15 } },
  smartphone: { weights: { brand: 20, model: 15, ram: 10, storage: 10, processor: 10, battery: 10, display: 10, price: 15 } },
  television: { weights: { brand: 20, model: 15, screenSize: 15, resolution: 10, displayType: 10, smartTvOs: 5, hdr: 5, price: 20 } },
  tv: { weights: { brand: 20, model: 15, screenSize: 15, resolution: 10, displayType: 10, smartTvOs: 5, hdr: 5, price: 20 } },
  monitor: { weights: { brand: 20, model: 15, screenSize: 15, resolution: 15, refreshRate: 10, panelType: 10, price: 15 } },
  display: { weights: { brand: 20, model: 15, screenSize: 15, resolution: 15, refreshRate: 10, panelType: 10, price: 15 } },
  camera: { weights: { brand: 20, model: 15, megapixels: 10, lensMount: 10, cameraType: 10, sensorType: 10, price: 25 } },
  mirrorless: { weights: { brand: 20, model: 15, megapixels: 10, lensMount: 10, cameraType: 10, sensorType: 10, price: 25 } },
  dslr: { weights: { brand: 20, model: 15, megapixels: 10, lensMount: 10, cameraType: 10, sensorType: 10, price: 25 } },
  audio: { weights: { brand: 20, model: 20, wireless: 10, battery: 10, driverSize: 10, bluetoothVersion: 10, price: 20 } },
  headphone: { weights: { brand: 20, model: 20, wireless: 10, battery: 10, driverSize: 10, bluetoothVersion: 10, price: 20 } },
  speaker: { weights: { brand: 20, model: 20, wireless: 10, battery: 10, driverSize: 10, bluetoothVersion: 10, price: 20 } },
  earbuds: { weights: { brand: 20, model: 20, wireless: 10, battery: 10, driverSize: 10, bluetoothVersion: 10, price: 20 } },
  tablet: { weights: { brand: 20, model: 15, storage: 10, ram: 10, processor: 10, display: 10, price: 25 } },
  ipad: { weights: { brand: 20, model: 15, storage: 10, ram: 10, processor: 10, display: 10, price: 25 } },
  watch: { weights: { brand: 20, model: 20, dialSize: 10, gps: 10, bluetooth: 10, battery: 10, price: 20 } },
  wearable: { weights: { brand: 20, model: 20, dialSize: 10, gps: 10, bluetooth: 10, battery: 10, price: 20 } },
  fashion: { weights: { brand: 20, productType: 20, material: 15, color: 10, pattern: 10, fit: 10, price: 15 } },
  clothing: { weights: { brand: 20, productType: 20, material: 15, color: 10, pattern: 10, fit: 10, price: 15 } },
  shoes: { weights: { brand: 20, productType: 20, material: 15, color: 10, price: 15 } },
  beauty: { weights: { brand: 20, shade: 15, volume: 15, productName: 30, price: 20 } },
  books: { weights: { isbn: 40, author: 20, publisher: 15, edition: 10, price: 15 } },
  gaming: { weights: { brand: 20, platform: 20, edition: 15, storage: 10, price: 35 } },
  console: { weights: { brand: 20, platform: 20, edition: 15, storage: 10, price: 35 } },
  home: { weights: { brand: 20, model: 15, capacity: 15, material: 10, dimensions: 10, price: 30 } },
  "home appliance": { weights: { brand: 20, model: 15, capacity: 15, energyRating: 10, price: 30 } },
  refrigerator: { weights: { brand: 20, model: 15, capacity: 15, doorType: 10, price: 30 } },
  sports: { weights: { brand: 20, sportType: 20, material: 15, model: 15, price: 30 } },
  toys: { weights: { brand: 20, ageGroup: 15, material: 15, model: 15, price: 35 } },
  health: { weights: { brand: 20, packSize: 15, quantity: 15, price: 30 } },
  office: { weights: { brand: 20, model: 20, dimensions: 15, compatibility: 15, price: 30 } },
  accessories: { weights: { brand: 20, productType: 20, model: 15, compatibility: 15, price: 30 } },
  charger: { weights: { brand: 20, compatibility: 25, capacity: 15, price: 30 } },
  "power bank": { weights: { brand: 20, capacity: 25, model: 15, price: 30 } },
  "memory card": { weights: { brand: 20, capacity: 25, speedClass: 10, formFactor: 10, price: 25 } },
  ssd: { weights: { brand: 20, capacity: 20, interface: 15, formFactor: 10, readSpeed: 10, price: 25 } },
};

function getRule(cat) {
  if (!cat) return null;
  const c = cat.toLowerCase().trim();
  for (const [key, rule] of Object.entries(SIMILARITY_RULES)) {
    if (c.includes(key)) return rule;
  }
  return null;
}

function scoreProduct(source, candidate, cat) {
  const rule = getRule(cat);
  if (!rule) return 50;

  const src = { ...source, ...extractComparisonAttributes(source) };
  const cand = { ...candidate, ...extractComparisonAttributes(candidate) };
  let earned = 0;
  let maxPossible = 0;
  const details = {};
  const w = rule.weights;

  const add = (weight, label, fn) => {
    maxPossible += weight;
    if (fn()) { earned += weight; details[label] = true; }
    else details[label] = false;
  };

  if (w.brand) add(w.brand, "brand", () => src.brand && cand.brand && brandsMatch(src.brand, cand.brand));
  if (w.model) add(w.model, "model", () => normalizeValue(src.modelNumber || src.model) === normalizeValue(cand.modelNumber || cand.model));
  if (w.modelNumber) add(w.modelNumber, "modelNumber", () => normalizeValue(src.modelNumber) === normalizeValue(cand.modelNumber));
  if (w.series) add(w.series, "series", () => normalizeValue(src.series) === normalizeValue(cand.series));

  if (w.processor) add(w.processor, "processor", () => normalizeValue(src.processor) === normalizeValue(cand.processor));
  if (w.gpu) add(w.gpu, "gpu", () => normalizeValue(src.gpu) === normalizeValue(cand.gpu));
  if (w.ram) add(w.ram, "ram", () => extractNumeric(src.ram) === extractNumeric(cand.ram));
  if (w.storage) add(w.storage, "storage", () => extractNumeric(src.storage) === extractNumeric(cand.storage));
  if (w.display) add(w.display, "display", () => numericTolerance(src.screenSize || src.displaySize, cand.screenSize || cand.displaySize, 0.5));
  if (w.screenSize) add(w.screenSize, "screenSize", () => numericTolerance(src.screenSize || src.displaySize, cand.screenSize || cand.displaySize, 0.5));
  if (w.resolution) add(w.resolution, "resolution", () => normalizeValue(src.resolution) === normalizeValue(cand.resolution));
  if (w.refreshRate) add(w.refreshRate, "refreshRate", () => extractNumeric(src.refreshRate) === extractNumeric(cand.refreshRate));
  if (w.panelType) add(w.panelType, "panelType", () => normalizeValue(src.panelType) === normalizeValue(cand.panelType));
  if (w.battery) add(w.battery, "battery", () => extractNumeric(src.battery) === extractNumeric(cand.battery));
  if (w.displayType) add(w.displayType, "displayType", () => normalizeValue(src.displayType) === normalizeValue(cand.displayType));
  if (w.smartTvOs) add(w.smartTvOs, "smartTvOs", () => normalizeValue(src.smartTvOs) === normalizeValue(cand.smartTvOs));
  if (w.hdr) add(w.hdr, "hdr", () => normalizeValue(src.hdr) === normalizeValue(cand.hdr));

  if (w.megapixels) add(w.megapixels, "megapixels", () => extractNumeric(src.megapixels) === extractNumeric(cand.megapixels));
  if (w.lensMount) add(w.lensMount, "lensMount", () => normalizeValue(src.lensMount) === normalizeValue(cand.lensMount));
  if (w.cameraType) add(w.cameraType, "cameraType", () => normalizeValue(src.cameraType) === normalizeValue(cand.cameraType));
  if (w.sensorType) add(w.sensorType, "sensorType", () => normalizeValue(src.sensorType) === normalizeValue(cand.sensorType));

  if (w.wireless) add(w.wireless, "wireless", () => !!src.wireless === !!cand.wireless);
  if (w.bluetoothVersion) add(w.bluetoothVersion, "bluetoothVersion", () => normalizeValue(src.bluetoothVersion) === normalizeValue(cand.bluetoothVersion));
  if (w.driverSize) add(w.driverSize, "driverSize", () => extractNumeric(src.driverSize) === extractNumeric(cand.driverSize));

  if (w.dialSize) add(w.dialSize, "dialSize", () => extractNumeric(src.dialSize) === extractNumeric(cand.dialSize));
  if (w.gps) add(w.gps, "gps", () => !!src.gps === !!cand.gps);
  if (w.bluetooth) add(w.bluetooth, "bluetooth", () => !!src.bluetooth === !!cand.bluetooth);

  if (w.capacity) add(w.capacity, "capacity", () => extractNumeric(src.capacity) === extractNumeric(cand.capacity));
  if (w.material) add(w.material, "material", () => normalizeValue(src.material) === normalizeValue(cand.material));
  if (w.color) add(w.color, "color", () => normalizeValue(src.color) === normalizeValue(cand.color));
  if (w.pattern) add(w.pattern, "pattern", () => normalizeValue(src.pattern) === normalizeValue(cand.pattern));
  if (w.fit) add(w.fit, "fit", () => normalizeValue(src.fit) === normalizeValue(cand.fit));
  if (w.productType) add(w.productType, "productType", () => normalizeValue(src.productType || src.subCategory) === normalizeValue(cand.productType || cand.subCategory));
  if (w.shade) add(w.shade, "shade", () => normalizeValue(src.shade) === normalizeValue(cand.shade));
  if (w.volume) add(w.volume, "volume", () => extractNumeric(src.volume) === extractNumeric(cand.volume));
  if (w.productName) add(w.productName, "productName", () => (src.name && cand.name && (normalizeValue(src.name).includes(normalizeValue(cand.name)) || normalizeValue(cand.name).includes(normalizeValue(src.name)))));
  if (w.isbn) add(w.isbn, "isbn", () => normalizeValue(src.isbn) === normalizeValue(cand.isbn));
  if (w.author) add(w.author, "author", () => normalizeValue(src.author) === normalizeValue(cand.author));
  if (w.publisher) add(w.publisher, "publisher", () => normalizeValue(src.publisher) === normalizeValue(cand.publisher));
  if (w.edition) add(w.edition, "edition", () => normalizeValue(src.edition) === normalizeValue(cand.edition));
  if (w.platform) add(w.platform, "platform", () => normalizeValue(src.platform) === normalizeValue(cand.platform));
  if (w.dimensions) add(w.dimensions, "dimensions", () => normalizeValue(src.dimensions) === normalizeValue(cand.dimensions));
  if (w.energyRating) add(w.energyRating, "energyRating", () => normalizeValue(src.energyRating) === normalizeValue(cand.energyRating));
  if (w.doorType) add(w.doorType, "doorType", () => normalizeValue(src.doorType) === normalizeValue(cand.doorType));
  if (w.sportType) add(w.sportType, "sportType", () => normalizeValue(src.sportType) === normalizeValue(cand.sportType));
  if (w.ageGroup) add(w.ageGroup, "ageGroup", () => normalizeValue(src.ageGroup) === normalizeValue(cand.ageGroup));
  if (w.packSize) add(w.packSize, "packSize", () => normalizeValue(src.packSize) === normalizeValue(cand.packSize));
  if (w.quantity) add(w.quantity, "quantity", () => extractNumeric(src.quantity) === extractNumeric(cand.quantity));
  if (w.compatibility) add(w.compatibility, "compatibility", () => normalizeValue(src.compatibility) === normalizeValue(cand.compatibility));
  if (w.speedClass) add(w.speedClass, "speedClass", () => normalizeValue(src.speedClass) === normalizeValue(cand.speedClass));
  if (w.formFactor) add(w.formFactor, "formFactor", () => normalizeValue(src.formFactor) === normalizeValue(cand.formFactor));
  if (w.interface) add(w.interface, "interface", () => normalizeValue(src.interface) === normalizeValue(cand.interface));
  if (w.readSpeed) add(w.readSpeed, "readSpeed", () => extractNumeric(src.readSpeed) === extractNumeric(cand.readSpeed));

  if (w.price) {
    maxPossible += w.price;
    const sp = src.currentPrice || src.originalPrice || 0;
    const cp = cand.currentPrice || cand.originalPrice || 0;
    if (sp > 0 && cp > 0) {
      const ratio = Math.min(sp, cp) / Math.max(sp, cp);
      if (ratio >= 0.8) { earned += w.price; details.price = true; }
      else details.price = false;
    }
  }

  if (maxPossible === 0) return { score: 0, details };
  return { score: Math.round((earned / maxPossible) * 100), details };
}

function deduplicate(products) {
  const seen = new Set();
  return products.filter(p => {
    const key = `${normalizeValue(p.brand)}|${normalizeValue(p.modelNumber || p.name)}|${(p.store || "").toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function diversify(products, maxPerBrand = 2, maxPerSeries = 2) {
  const brandCount = {};
  const seriesCount = {};
  return products.filter(p => {
    const bKey = normalizeValue(p.brand) || "unknown";
    const sKey = normalizeValue(p.series) || "unknown";
    brandCount[bKey] = (brandCount[bKey] || 0) + 1;
    seriesCount[sKey] = (seriesCount[sKey] || 0) + 1;
    return brandCount[bKey] <= maxPerBrand && seriesCount[sKey] <= maxPerSeries;
  });
}

export async function getSimilarProducts(productId, limit) {

  const product = await CanonicalProduct.findById(productId).lean();
  if (!product) return [];

  const cat = product.category || "";
  const candidates = await CanonicalProduct.find({
    _id: { $ne: productId },
    category: cat,
  }).limit(50).lean();

  if (candidates.length === 0) return [];

  const scored = candidates.map(c => ({
    ...c,
    _similarity: scoreProduct(product, c, cat),
  }));

  scored.sort((a, b) => b._similarity.score - a._similarity.score);

  const deduped = deduplicate(scored);
  const diversified = diversify(deduped);

  const highQuality = diversified.filter(s => s._similarity.score >= 70);

  let final;
  if (highQuality.length >= 3) {
    final = highQuality;
  } else {
    final = diversified;
    if (final.length < 3) {
      // When `limit` is not provided, we still use it to bound the fallback query,
      // otherwise the fallback would be effectively unbounded.
      const safeLimit = typeof limit === 'number' && limit > 0 ? limit : 8;

      const popular = await CanonicalProduct.find({
        _id: { $ne: productId },
        category: cat,
      }).sort({ cheapestPrice: 1 }).limit(safeLimit * 2).lean();

      const existingIds = new Set(final.map(p => p._id.toString()));
      const existingKeys = new Set();
      final.forEach(p => existingKeys.add(`${normalizeValue(p.brand)}|${normalizeValue(p.modelNumber || p.name)}|${(p.store || "").toLowerCase()}`));

      for (const p of popular) {
        if (typeof limit === 'number' && limit > 0) {
          if (final.length >= limit) break;
        }

        const pKey = `${normalizeValue(p.brand)}|${normalizeValue(p.modelNumber || p.name)}|${(p.store || "").toLowerCase()}`;
        if (existingIds.has(p._id.toString()) || existingKeys.has(pKey)) continue;
        existingIds.add(p._id.toString());
        existingKeys.add(pKey);
        final.push({ ...p, _similarity: { score: 0, details: { fallback: true } } });
      }
    }
  }


  const result = typeof limit === 'number'
    ? diversified.slice(0, limit)
    : diversified;

  return result.map(p => ({
    _id: p._id,
    name: p.normalizedTitle || p.name,
    category: p.category,
    brand: p.brand,
    currentPrice: p.cheapestPrice,
    originalPrice: Math.max(...(p.stores?.map(s => s.originalPrice || s.currentPrice) || [0])),
    image: p.stores?.find(s => s.image)?.image || "",
    rating: p.stores?.reduce((max, s) => Math.max(max, s.rating || 0), 0) || 0,
    reviewCount: p.stores?.reduce((sum, s) => sum + (s.reviews || 0), 0) || 0,
    url: p.stores?.[0]?.url || "",
    store: p.stores?.map(s => s.store).join(", ") || "",
    modelNumber: p.modelNumber,
    series: p.series,
    processor: p.specifications?.processor || p.processor,
    ram: p.specifications?.ram || p.ram,
    storage: p.specifications?.storage || p.storage,
    screenSize: p.specifications?.screenSize || p.screenSize || p.displaySize,
    gpu: p.specifications?.gpu || p.gpu,
    battery: p.specifications?.battery || p.battery,
    color: p.specifications?.color || p.color,
    inStock: p.stores?.some(s => s.availability !== false) ?? true,
    similarityScore: p._similarity?.score || 0,
    similarityDetails: p._similarity?.details || {},
  }));
}
