import CanonicalProduct from "../../../models/CanonicalProduct.js";
import { info } from "../Logger.js";
import { getCategoryLabel, getCategoryNames, getProductSubtypes, detectVariant } from "../KeywordManager.js";
import { normalizeModelNumber, normalizeCapacity } from "./Normalizer.js";

const LABEL_TO_KEY = {};
for (const key of getCategoryNames()) {
  const label = getCategoryLabel(key);
  LABEL_TO_KEY[label.toLowerCase().replace(/\s+/g, "")] = key;
}

const STORE_PRIORITY = ["amazon", "flipkart", "croma"];

function pickReferenceProduct(items) {
  let best = items[0];
  let bestRank = STORE_PRIORITY.indexOf(best.store);
  if (bestRank < 0) bestRank = STORE_PRIORITY.length;
  for (let i = 1; i < items.length; i++) {
    const rank = STORE_PRIORITY.indexOf(items[i].store);
    const effectiveRank = rank < 0 ? STORE_PRIORITY.length : rank;
    if (effectiveRank < bestRank) {
      best = items[i];
      bestRank = effectiveRank;
    }
  }
  return best;
}

function buildSpecifications(refProduct) {
  const attrs = refProduct.normalizedAttributes || {};
  const specs = {};

  const fieldMap = {
    manufacturerModel: "modelNumber",
    family: "series",
    color: "color",
    weight: "weight",
    screenSizeFull: "screenSize",
    screenSizeValue: "screenSizeValue",
    display: "display",
    displayTechnology: "displayTechnology",
    resolution: "resolution",
    refreshRate: "refreshRate",
    cpuFull: "processor",
    cpuGeneration: "processorGeneration",
    gpuFull: "gpu",
    ramFull: "ram",
    storageFull: "storage",
    storageType: "storageType",
    os: "operatingSystem",
    battery: "battery",
    chipset: "chipset",
    rearCamera: "rearCamera",
    frontCamera: "frontCamera",
    capacity: "capacity",
    loadingType: "loadingType",
    washPrograms: "washPrograms",
    spinSpeed: "spinSpeed",
    drumMaterial: "drumMaterial",
    doorType: "doorType",
    frostType: "frostType",
    compressorType: "compressorType",
    shelfMaterial: "shelfMaterial",
    energyRating: "energyRating",
    connectivity: "connectivity",
    batteryLife: "batteryLife",
    noiseCancellation: "noiseCancellation",
    waterResistance: "waterResistance",
    driverUnit: "driverUnit",
    sensor: "sensor",
    zoom: "zoom",
    megapixel: "megapixel",
    compatibility: "compatibility",
  };

  for (const [attrKey, specKey] of Object.entries(fieldMap)) {
    if (attrs[attrKey]) {
      specs[specKey] = attrs[attrKey].toString();
    }
  }

  return specs;
}

function buildCanonicalName(refProduct) {
  const rawCategory = (refProduct.category || "");
  const normalized = rawCategory.toLowerCase().replace(/\s+/g, "");
  const category = LABEL_TO_KEY[normalized] || normalized;
  const brand = (refProduct.brand || "").toLowerCase();
  const attrs = refProduct.normalizedAttributes || {};

  // Always include model number to prevent name collisions
  const mn = attrs.manufacturerModel ? "|mn" + normalizeModelNumber(attrs.manufacturerModel) : "";
  // Include capacity to distinguish different sizes
  const cap = attrs.capacity ? "|cap" + attrs.capacity.toString().toLowerCase().replace(/\s+/g, "") : "";
  // Include variant to prevent cross-variant merges (Pro vs non-Pro etc.)
  const variant = detectVariant(refProduct.title || "", category);
  const variantPart = variant ? "|v" + variant.toLowerCase().replace(/\s+/g, "") : "";

  switch (category) {
    case "laptops": {
      const cpu = attrs.cpuFamily || "nocpu";
      const gen = attrs.cpuGeneration || "";
      const ram = attrs.ramAmount || 0;
      const storage = attrs.storageAmount || 0;
      return "laptop|" + brand + variantPart + mn + "|" + cpu + (gen ? "|" + gen : "") + "|r" + ram + "|s" + storage;
    }
    case "mobile": {
      const storage = attrs.storageAmount || 0;
      return "mobile|" + brand + variantPart + mn + "|st" + storage;
    }
    case "tv": {
      const ss = attrs.screenSizeValue || 0;
      return "tv|" + brand + variantPart + mn + "|s" + ss;
    }
    case "washingmachine": {
      const load = attrs.loadingType || "noload";
      return "wm|" + brand + variantPart + mn + cap + "|" + load;
    }
    case "refrigerator": {
      const door = attrs.doorType || "nodoor";
      return "fridge|" + brand + variantPart + mn + cap + "|" + door;
    }
    case "airconditioner": {
      return "ac|" + brand + variantPart + mn + cap;
    }
    case "microwave": {
      return "mw|" + brand + variantPart + mn + cap;
    }
    case "monitor": {
      return "mon|" + brand + variantPart + mn;
    }
    case "printer": {
      return "prt|" + brand + variantPart + mn;
    }
    case "speaker": {
      return "spk|" + brand + variantPart + mn;
    }
    case "soundbar": {
      return "snd|" + brand + variantPart + mn;
    }
    case "earbuds": {
      return "ear|" + brand + variantPart + mn;
    }
    case "headphones": {
      return "hed|" + brand + variantPart + mn;
    }
    case "smartwatch": {
      return "swt|" + brand + variantPart + mn;
    }
    case "camera": {
      return "cam|" + brand + variantPart + mn;
    }
    case "tablet": {
      const storage = attrs.storageAmount || 0;
      return "tab|" + brand + variantPart + mn + "|s" + storage;
    }
    case "aircooler": {
      return "acool|" + brand + variantPart + mn + cap;
    }
    case "waterpurifier": {
      return "wp|" + brand + variantPart + mn;
    }
    case "vacuumcleaner": {
      return "vac|" + brand + variantPart + mn;
    }
    case "dishwasher": {
      return "dw|" + brand + variantPart + mn;
    }
    case "router": {
      return "rt|" + brand + variantPart + mn;
    }
    case "powerbank": {
      return "pb|" + brand + variantPart + mn;
    }
    case "keyboard": {
      return "kb|" + brand + variantPart + mn;
    }
    case "mouse": {
      return "ms|" + brand + variantPart + mn;
    }
    default:
      return "product|" + brand + variantPart + mn + "|" + category;
  }
}

function buildStoreOffers(items) {
  const storeMap = new Map();

  for (const item of items) {
    const price = item.price || 0;
    const originalPrice = item.originalPrice || price;
    const offer = {
      store: item.store,
      productId: item.productId || "",
      name: item.title || item.name || "",
      url: item.url || "",
      currentPrice: price,
      originalPrice: originalPrice,
      discount: originalPrice > price ? Math.round((1 - price / originalPrice) * 100) : 0,
      rating: item.rating ? parseFloat(item.rating) || 0 : 0,
      reviews: item.reviewCount ? parseInt(item.reviewCount) || 0 : 0,
      availability: item.availability !== "out of stock" && item.availability !== "Currently unavailable",
      seller: item.seller || "",
      image: item.image || "",
      delivery: item.delivery || "",
      lastUpdated: new Date(),
    };
    storeMap.set(item.store, offer);
  }

  return Array.from(storeMap.values());
}

/**
 * Validate that all products in a group are actually the same product.
 * Logs detailed diagnostics for every store URL.
 * Returns the filtered group (excluding non-matching products).
 */
function validateGroup(group, canonicalName) {
  if (group.length < 2) {
    info("VALIDATE", "Skipping group < 2 for " + canonicalName);
    return null;
  }

  const ref = group[0];
  const refAttrs = ref.normalizedAttributes || {};
  const refMN = normalizeModelNumber(refAttrs.manufacturerModel);
  const refBrand = (ref.brand || "").toLowerCase();
  const refCategory = (ref.category || "").toLowerCase().replace(/\s+/g, "");

  const valid = [];
  const errors = [];

  for (const item of group) {
    const itemAttrs = item.normalizedAttributes || {};
    const itemMN = normalizeModelNumber(itemAttrs.manufacturerModel);
    const itemBrand = (item.brand || "").toLowerCase();
    const itemCategory = (item.category || "").toLowerCase().replace(/\s+/g, "");
    const itemStore = item.store;
    const itemTitle = (item.title || "").slice(0, 80);
    const itemURL = (item.url || "").slice(0, 120);

    // Check brand match
    if (itemBrand !== refBrand) {
      const msg = "REJECT store=" + itemStore + " url=" + itemURL + " title=\"" + itemTitle + "\" reason=Brand mismatch: " + itemBrand + " vs ref " + refBrand;
      info("VALIDATE", msg);
      errors.push(msg);
      continue;
    }

    // Check category match
    if (itemCategory !== refCategory) {
      const msg = "REJECT store=" + itemStore + " url=" + itemURL + " title=\"" + itemTitle + "\" reason=Category mismatch: " + itemCategory + " vs ref " + refCategory;
      info("VALIDATE", msg);
      errors.push(msg);
      continue;
    }

    // Check model number match (if both have non-empty)
    if (refMN && itemMN && refMN !== itemMN) {
      const msg = "REJECT store=" + itemStore + " url=" + itemURL + " title=\"" + itemTitle + "\" reason=Model mismatch: " + itemMN + " vs ref " + refMN;
      info("VALIDATE", msg);
      errors.push(msg);
      continue;
    }

    // Check variant match (defense-in-depth)
    const refVariant = detectVariant(ref.title || "", refCategory);
    const itemVariant = detectVariant(item.title || "", itemCategory);
    if (refVariant && itemVariant) {
      if (refVariant.toLowerCase() !== itemVariant.toLowerCase()) {
        const msg = "REJECT store=" + itemStore + " url=" + itemURL + " title=\"" + itemTitle + "\" reason=Variant mismatch: " + itemVariant + " vs ref " + refVariant;
        info("VALIDATE", msg);
        errors.push(msg);
        continue;
      }
    } else if (refVariant && !itemVariant) {
      const msg = "REJECT store=" + itemStore + " url=" + itemURL + " title=\"" + itemTitle + "\" reason=Variant missing: expected " + refVariant;
      info("VALIDATE", msg);
      errors.push(msg);
      continue;
    } else if (!refVariant && itemVariant) {
      const msg = "REJECT store=" + itemStore + " url=" + itemURL + " title=\"" + itemTitle + "\" reason=Unexpected variant: " + itemVariant + " (ref has none)";
      info("VALIDATE", msg);
      errors.push(msg);
      continue;
    }

    // For categories with capacity, check capacity match
    const capacityCategories = ["refrigerator", "washingmachine", "airconditioner", "microwave", "aircooler", "powerbank"];
    const normalized = refCategory;
    if (capacityCategories.includes(normalized)) {
      const refCap = normalizeCapacity(refAttrs.capacity);
      const itemCap = normalizeCapacity(itemAttrs.capacity);
      if (refCap.amount > 0 && itemCap.amount > 0) {
        const ratio = Math.max(refCap.amount, itemCap.amount) / Math.min(refCap.amount, itemCap.amount);
        if (ratio > 1.15) {
          const msg = "REJECT store=" + itemStore + " url=" + itemURL + " title=\"" + itemTitle + "\" reason=Capacity mismatch: " + itemCap.amount + itemCap.unit + " vs ref " + refCap.amount + refCap.unit;
          info("VALIDATE", msg);
          errors.push(msg);
          continue;
        }
      }
    }

    // Product passed all checks - log acceptance
    const logMsg = "ACCEPT store=" + itemStore + " url=" + itemURL + " title=\"" + itemTitle + "\" model=" + (itemMN || "N/A") + " canonical=" + canonicalName;
    info("VALIDATE", logMsg);
    valid.push(item);
  }

  if (valid.length < 2) {
    info("VALIDATE", "Group reduced to " + valid.length + " valid items for " + canonicalName + " — skipping");
    return null;
  }

  if (errors.length > 0) {
    info("VALIDATE", "Filtered " + errors.length + " invalid items from group for " + canonicalName + " (" + valid.length + " remain)");
  }

  return valid;
}

export async function createCanonicalFromGroup(group) {
  if (!group || group.length < 2) {
    info("CANONICAL", "Skipping group with < 2 items");
    return null;
  }

  const refProduct = pickReferenceProduct(group);
  const canonicalName = buildCanonicalName(refProduct);

  // Validate all products in the group before saving
  const validGroup = validateGroup(group, canonicalName);
  if (!validGroup) return null;

  const storeOffers = buildStoreOffers(validGroup);

  const prices = storeOffers.map(s => s.currentPrice).filter(p => Number.isFinite(p) && p > 0);
  const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
  const cheapestStore = prices.length > 0
    ? storeOffers.find(s => s.currentPrice === minPrice)?.store || ""
    : "";

  const specs = buildSpecifications(refProduct);

  try {
    const canonical = await CanonicalProduct.findOneAndUpdate(
      { canonicalName },
      {
        $set: {
          stores: storeOffers,
          cheapestPrice: minPrice,
          cheapestStore: cheapestStore,
          matchedStores: storeOffers.length,
        },
        $setOnInsert: {
          canonicalName,
          normalizedTitle: refProduct.title || "",
          brand: refProduct.brand || "",
          category: refProduct.category || "",
          modelNumber: refProduct.normalizedAttributes?.manufacturerModel || "",
          specifications: specs,
        },
      },
      { upsert: true, new: true }
    );

    const action = canonical.__v === 0 ? "Created" : "Updated";
    info("CANONICAL", action + ": " + canonicalName.slice(0, 60) + " (" + storeOffers.length + " stores)");
    for (const offer of storeOffers) {
      info("CANONICAL", "  -> Store=" + offer.store + " price=" + offer.currentPrice + " url=" + (offer.url || "").slice(0, 80));
    }
    return canonical;
  } catch (err) {
    info("CANONICAL", "Error creating canonical for " + canonicalName + ": " + err.message);
    return null;
  }
}

export async function getReferenceProduct(group) {
  return pickReferenceProduct(group);
}
