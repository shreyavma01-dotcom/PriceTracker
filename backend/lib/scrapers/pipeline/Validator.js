import CanonicalProduct from "../../../models/CanonicalProduct.js";
import StagingProduct from "./StagingProduct.js";
import { info, warn } from "../Logger.js";

function count(issues, key, msg) {
  if (!issues[key]) issues[key] = [];
  issues[key].push(msg);
}

export async function validateAll() {
  const issues = {};
  const canonicals = await CanonicalProduct.find({}).lean();

  // 1. No single-store products
  const singleStore = canonicals.filter(c => c.matchedStores < 2);
  if (singleStore.length > 0) {
    count(issues, "singleStore", singleStore.length + " products have < 2 stores");
  }

  // 2. No duplicate URLs across products
  const urlMap = new Map();
  for (const c of canonicals) {
    for (const s of c.stores || []) {
      if (!s.url) continue;
      const key = s.url.trim().toLowerCase();
      if (!urlMap.has(key)) urlMap.set(key, []);
      urlMap.get(key).push({ id: c._id, name: c.normalizedTitle?.slice(0, 40), store: s.store });
    }
  }
  for (const [url, entries] of urlMap) {
    if (entries.length > 1) {
      count(issues, "duplicateUrls", url.slice(0, 60) + " appears in " + entries.length + " products");
    }
  }

  // 3. No duplicate stores per product
  for (const c of canonicals) {
    const stores = c.stores?.map(s => s.store) || [];
    const unique = new Set(stores);
    if (unique.size !== stores.length) {
      count(issues, "duplicateStores", c.canonicalName + " has duplicate stores");
    }
  }

  // 4. Model number consistency
  for (const c of canonicals) {
    const specs = c.specifications || {};
    const category = (c.category || "").toLowerCase();

    if (category === "laptops" || category === "Laptops") {
      if (!specs.ram) count(issues, "laptopMissingRam", c.canonicalName);
      if (!specs.storage) count(issues, "laptopMissingStorage", c.canonicalName);
      if (!specs.processor) count(issues, "laptopMissingCPU", c.canonicalName);
    }
    if (category === "tvs" || category === "TVs" || category === "tv") {
      if (!specs.screenSize) count(issues, "tvMissingScreenSize", c.canonicalName);
      if (!specs.displayTechnology) count(issues, "tvMissingDisplayTech", c.canonicalName);
    }
    if (category === "mobile" || category === "Mobiles" || category === "mobiles") {
      if (!specs.storage) count(issues, "mobileMissingStorage", c.canonicalName);
    }
  }

  // 5. Price consistency (prices within reasonable range per category)
  for (const c of canonicals) {
    const prices = (c.stores || []).map(s => s.currentPrice).filter(p => Number.isFinite(p) && p > 0);
    if (prices.length >= 2) {
      const min = Math.min(...prices);
      const max = Math.max(...prices);
      if (max / min > 2.0) {
        count(issues, "priceAnomaly", c.canonicalName + " prices: " + prices.map(p => "₹" + p).join(", "));
      }
    }
  }

  // 6. Staging cleanup check
  const unmatchedStaging = await StagingProduct.countDocuments({ matched: false });
  if (unmatchedStaging > 0) {
    count(issues, "unmatchedStaging", unmatchedStaging + " staging products still unmatched");
  }

  // Report
  const totalIssues = Object.values(issues).reduce((sum, arr) => sum + arr.length, 0);
  if (totalIssues === 0) {
    info("VALIDATOR", "All validation checks passed (" + canonicals.length + " products)");
  } else {
    for (const [key, msgs] of Object.entries(issues)) {
      warn("VALIDATOR", key + ": " + msgs.length + " issues");
      for (const msg of msgs.slice(0, 10)) {
        warn("VALIDATOR", "  " + msg);
      }
      if (msgs.length > 10) warn("VALIDATOR", "  ... and " + (msgs.length - 10) + " more");
    }
  }

  return { issues, totalIssues };
}
