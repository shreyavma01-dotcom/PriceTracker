import CanonicalProduct from "../../models/CanonicalProduct.js";
import { getPage, renderedHTML, takeScreenshot } from "./browser.js";
import { info, warn, error, saveDebugArtifact } from "./Logger.js";
import { updatePriceHistory } from "./PriceUpdater.js";
import { mapSpecLabel, parseSpecTable, parseSpecJSONLD } from "./specMapper.js";

const MAX_CONCURRENT = 3;
const DETAIL_TIMEOUT = 35000;

const STORE_DETAIL_EXTRACTORS = {
  amazon: extractAmazonDetailFromHTML,
  flipkart: extractFlipkartDetailFromHTML,
  croma: extractCromaDetailFromHTML,
};

const STORE_PRODUCT_PATTERNS = {
  amazon: [/^https?:\/\/(?:www\.)?amazon\.in\//i, /^https?:\/\/(?:www\.)?amazon\.[a-z.]+\//i],
  flipkart: [/^https?:\/\/(?:www\.)?flipkart\.com\//i],
  croma: [/^https?:\/\/(?:www\.)?croma\.com\//i],
};

function identifyStore(url) {
  for (const [store, patterns] of Object.entries(STORE_PRODUCT_PATTERNS)) {
    if (patterns.some(p => p.test(url))) return store;
  }
  return null;
}

async function extractAmazonDetailFromHTML(html, url) {
  const $ = await cheerioLoad(html);
  const result = {};
  const titleEl = $("#productTitle, #title, h1.a-spacing-small");
  result.name = titleEl.first().text().trim();
  const asinMatch = url.match(/\/dp\/([A-Z0-9]{10})/);
  if (asinMatch) result.sku = asinMatch[1];
  const priceEl = $(".a-price .a-offscreen, .a-price-whole, #priceblock_ourprice, #corePrice_desktop .a-price .a-offscreen");
  result.currentPrice = parsePrice(priceEl.first().text().trim());
  const mrpEl = $(".a-price.a-text-price .a-offscreen, #priceblock_listprice, .a-text-strike");
  result.originalPrice = parsePrice(mrpEl.first().text().trim()) || result.currentPrice;
  const imgEl = $("#landingImage, #imgTagWrapperId img, #main-image");
  result.imageUrl = imgEl.attr("src") || imgEl.attr("data-a-dynamic-image")?.split('"')[0] || "";
  const features = [];
  $("#feature-bullets li, .a-unordered-list li, #productDescription p").each((_, el) => {
    const text = $(el).text().trim();
    if (text) features.push(text);
  });
  result.description = features.slice(0, 5).join(" | ");
  const specRows = $("#productDetails_techSpec_section_1 tr, .a-normal .a-section table tr");
  specRows.each((_, row) => {
    const label = $(row).find("th, td:first").text().trim().toLowerCase();
    const value = $(row).find("td:last").text().trim();
    if (label.includes("ram")) result.ram = value;
    else if (label.includes("storage") || label.includes("hard drive") || label.includes("ssd")) result.storage = value;
    else if (label.includes("processor") || label.includes("cpu")) result.processor = value;
    else if (label.includes("screen") || label.includes("display") || label.includes("inch")) result.screenSize = value;
    else if (label.includes("color")) result.color = value;
    else if (label.includes("model") || label.includes("model number")) result.modelNumber = value;
    else if (label.includes("brand")) result.brand = value || result.brand;
  });
  // Parse spec tables
  const specSources = [
    { rows: "#productDetails_techSpec_section_1 tr", label: "th, td:first", value: "td:last" },
    { rows: "#productOverview_feature_div tr", label: "td:first, th:first", value: "td:last" },
    { rows: "#technicalSpecifications_section tr", label: "td:first, th:first", value: "td:last" },
    { rows: ".a-normal .a-section table tr", label: "td:first, th:first", value: "td:last" },
    { rows: ".prodDetTable tr", label: "td:first", value: "td:last" },
  ];
  for (const src of specSources) {
    Object.assign(result, parseSpecTable($, src.rows, src.label, src.value));
  }
  Object.assign(result, parseSpecJSONLD($));

  // Map extracted fields into top-level result keys
  const specFieldMap = {
    screenSize: "screenSize", displayTechnology: "displayTechnology", resolution: "resolution",
    refreshRate: "refreshRate", hdrSupport: "hdrSupport", operatingSystem: "operatingSystem",
    processor: "processor", ram: "ram", storage: "storage", audioOutput: "audioOutput",
    speakerConfig: "speakerConfig", hdmiPorts: "hdmiPorts", usbPorts: "usbPorts",
    wifi: "wifi", bluetooth: "bluetooth", chromecastAirplay: "chromecastAirplay",
    voiceAssistant: "voiceAssistant", powerConsumption: "powerConsumption",
    wallMountSupport: "wallMountSupport", dimensions: "dimensions", weight: "weight",
    warranty: "warranty", series: "series", color: "color", modelNumber: "modelNumber",
    processorGeneration: "processorGeneration", gpu: "gpu", ramType: "ramType",
    ramExpandable: "ramExpandable", storageType: "storageType", displaySize: "displaySize",
    displayType: "displayType", brightness: "brightness", keyboard: "keyboard",
    webcam: "webcam", battery: "battery", fastCharging: "fastCharging", ports: "ports",
    model: "model", chipset: "chipset", rearCamera: "rearCamera", frontCamera: "frontCamera",
    wirelessCharging: "wirelessCharging", simType: "simType", g5Support: "g5Support",
    fingerprintSensor: "fingerprintSensor", faceUnlock: "faceUnlock", ipRating: "ipRating",
    applianceType: "applianceType", power: "power", tempSettings: "tempSettings",
    speedSettings: "speedSettings", plateMaterial: "plateMaterial", bladeMaterial: "bladeMaterial",
    runtime: "runtime", chargingTime: "chargingTime", cordLength: "cordLength",
    waterproof: "waterproof", attachments: "attachments",
    capacity: "capacity", loadingType: "loadingType", washPrograms: "washPrograms",
    spinSpeed: "spinSpeed", drumMaterial: "drumMaterial",
    doorType: "doorType", frostType: "frostType", compressorType: "compressorType",
    shelfMaterial: "shelfMaterial", energyRating: "energyRating",
    connectivity: "connectivity", batteryLife: "batteryLife", noiseCancellation: "noiseCancellation",
    waterResistance: "waterResistance", driverUnit: "driverUnit",
    sensor: "sensor", zoom: "zoom", megapixel: "megapixel", compatibility: "compatibility",
  };
  for (const [from, to] of Object.entries(specFieldMap)) {
    if (result[from] && !result[to]) result[to] = result[from];
  }

  result.rating = $(".a-icon-alt, .a-star-rating .a-icon-alt").first().text().trim();
  result.reviewCount = $("#acrCustomerReviewText, .a-size-small .a-size-base").first().text().trim();
  result.availability = $("#availability span, .a-color-success").first().text().trim();
  return result;
}

async function extractFlipkartDetailFromHTML(html, url) {
  const $ = await cheerioLoad(html);
  const result = {};
  const titleEl = $("h1 span.VU-ZEz, .B_NuCI, h1._9E25nV");
  result.name = titleEl.first().text().trim();
  const fidMatch = url.match(/\/p\/([a-z0-9]+)/i);
  if (fidMatch) result.sku = fidMatch[1];
  const priceEl = $(".Nx9bqj, ._30jeq3, ._16Jk6d");
  result.currentPrice = parsePrice(priceEl.first().text().trim());
  const mrpEl = $("._3I9_wc, ._3eCShy, ._2aPpY7 span._16Jk6d:not(.Nx9bqj)");
  result.originalPrice = parsePrice(mrpEl.first().text().trim()) || result.currentPrice;
  const imgEl = $("._396cs4 img, .CXW8mj img, ._2r_T1I img");
  result.imageUrl = imgEl.attr("src") || "";
  const features = [];
  $("._1HmJkr ul li, ._3Fm-hO ul li, ._1mXcCf ul li").each((_, el) => {
    const text = $(el).text().trim();
    if (text) features.push(text);
  });
  result.description = features.slice(0, 5).join(" | ");
  const specRows = $("._1UhVsV table tr, ._3dFhRj table tr, ._3rwGjD tr");
  specRows.each((_, row) => {
    const label = $(row).find("td:first, th:first").text().trim().toLowerCase();
    const value = $(row).find("td:last").text().trim();
    if (label.includes("ram")) result.ram = value;
    else if (label.includes("storage") || label.includes("rom")) result.storage = value;
    else if (label.includes("processor")) result.processor = value;
    else if (label.includes("display") || label.includes("screen")) result.screenSize = value;
    else if (label.includes("color")) result.color = value;
    else if (label.includes("model")) result.modelNumber = value;
    else if (label.includes("brand")) result.brand = value || result.brand;
  });
  // Parse spec tables
  const specSources = [
    { rows: "._1UhVsV table tr, ._1UhVsV tr", label: "td:first, th:first", value: "td:last" },
    { rows: "._3dFhRj table tr, ._3dFhRj tr", label: "td:first, th:first", value: "td:last" },
    { rows: "._3rwGjD tr", label: "td:first, th:first", value: "td:last" },
    { rows: "._3nY6x8 tr", label: "td:first, th:first", value: "td:last" },
    { rows: "._3_3Jvs tr", label: "td:first, th:first", value: "td:last" },
    { rows: "._1i0vAw tr", label: "td:first, th:first", value: "td:last" },
  ];
  for (const src of specSources) {
    Object.assign(result, parseSpecTable($, src.rows, src.label, src.value));
  }
  Object.assign(result, parseSpecJSONLD($));

  // Map extracted fields into top-level result keys (same mapping as Amazon)
  const specFieldMap = {
    screenSize: "screenSize", displayTechnology: "displayTechnology", resolution: "resolution",
    refreshRate: "refreshRate", hdrSupport: "hdrSupport", operatingSystem: "operatingSystem",
    processor: "processor", ram: "ram", storage: "storage", audioOutput: "audioOutput",
    speakerConfig: "speakerConfig", hdmiPorts: "hdmiPorts", usbPorts: "usbPorts",
    wifi: "wifi", bluetooth: "bluetooth", chromecastAirplay: "chromecastAirplay",
    voiceAssistant: "voiceAssistant", powerConsumption: "powerConsumption",
    wallMountSupport: "wallMountSupport", dimensions: "dimensions", weight: "weight",
    warranty: "warranty", series: "series", color: "color", modelNumber: "modelNumber",
    processorGeneration: "processorGeneration", gpu: "gpu", ramType: "ramType",
    ramExpandable: "ramExpandable", storageType: "storageType", displaySize: "displaySize",
    displayType: "displayType", brightness: "brightness", keyboard: "keyboard",
    webcam: "webcam", battery: "battery", fastCharging: "fastCharging", ports: "ports",
    model: "model", chipset: "chipset", rearCamera: "rearCamera", frontCamera: "frontCamera",
    wirelessCharging: "wirelessCharging", simType: "simType", g5Support: "g5Support",
    fingerprintSensor: "fingerprintSensor", faceUnlock: "faceUnlock", ipRating: "ipRating",
    applianceType: "applianceType", power: "power", tempSettings: "tempSettings",
    speedSettings: "speedSettings", plateMaterial: "plateMaterial", bladeMaterial: "bladeMaterial",
    runtime: "runtime", chargingTime: "chargingTime", cordLength: "cordLength",
    waterproof: "waterproof", attachments: "attachments",
    capacity: "capacity", loadingType: "loadingType", washPrograms: "washPrograms",
    spinSpeed: "spinSpeed", drumMaterial: "drumMaterial",
    doorType: "doorType", frostType: "frostType", compressorType: "compressorType",
    shelfMaterial: "shelfMaterial", energyRating: "energyRating",
    connectivity: "connectivity", batteryLife: "batteryLife", noiseCancellation: "noiseCancellation",
    waterResistance: "waterResistance", driverUnit: "driverUnit",
    sensor: "sensor", zoom: "zoom", megapixel: "megapixel", compatibility: "compatibility",
  };
  for (const [from, to] of Object.entries(specFieldMap)) {
    if (result[from] && !result[to]) result[to] = result[from];
  }

  result.rating = $("._3LWZlK, ._1BweBk, .gUuXy-").first().text().trim();
  result.reviewCount = $("._2a4QrT span, ._3UyGXs span").first().text().trim();
  result.availability = $("._3e7dJX, ._1sJgqc").first().text().trim();
  return result;
}

function cleanPrice(v) {
  if (v == null) return null;
  const s = typeof v === "string" ? v : String(v);
  return parseFloat(s.replace(/[^0-9.]/g, "")) || null;
}

async function extractCromaDetailFromHTML(html, url) {
  const $ = await cheerioLoad(html);
  const result = {};
  const titleEl = $("h1, .product-title, [data-testid='productTitle'], .pdp-title");
  result.name = titleEl.first().text().trim();
  const cromaCodeMatch = url.match(/\/p\/([a-z0-9-]+)/i);
  if (cromaCodeMatch) result.sku = cromaCodeMatch[1];
  const priceEl = $(".amount, .price, [data-testid='productPrice'], .pdp-price");
  result.currentPrice = parsePrice(priceEl.first().text().trim());
  const mrpEl = $(".mr-price, [data-testid='mrpPrice'], .pdp-mrp");
  result.originalPrice = parsePrice(mrpEl.first().text().trim()) || result.currentPrice;
  const imgEl = $(".product-image img, [data-testid='productImage'] img, .pdp-image img");
  result.imageUrl = imgEl.attr("src") || "";
  const features = [];
  $("[data-testid='productDescription'] li, .pdp-description li, .product-specs li, .highlights li").each((_, el) => {
    const text = $(el).text().trim();
    if (text) features.push(text);
  });
  result.description = features.slice(0, 5).join(" | ");
  // Parse spec tables
  const specSources = [
    { rows: "table.spec-table tr, .specs-table tr", label: "td:first, th:first", value: "td:last" },
    { rows: "[data-testid='specifications'] tr", label: "td:first, th:first", value: "td:last" },
    { rows: ".product-specs tr, .pdp-specs tr", label: "td:first, th:first", value: "td:last" },
    { rows: ".specifications tr", label: "td:first, th:first", value: "td:last" },
  ];
  for (const src of specSources) {
    Object.assign(result, parseSpecTable($, src.rows, src.label, src.value));
  }

  // Try to extract from __INITIAL_DATA__ JSON attributes
  const initKey = "__INITIAL_DATA__";
  let dataStart = html.indexOf(initKey);
  if (dataStart < 0) dataStart = html.indexOf("initialData");
  if (dataStart >= 0) {
    const brace = html.indexOf("{", dataStart);
    if (brace >= 0) {
      let depth = 0, inStr = false, esc = false, json = "";
      for (let i = brace; i < html.length; i++) {
        const ch = html[i];
        if (esc) { esc = false; json += ch; continue; }
        if (inStr) {
          if (ch === "\\") esc = true;
          else if (ch === '"') inStr = false;
          json += ch; continue;
        }
        if (ch === '"') { inStr = true; json += ch; continue; }
        if (ch === "{") depth++;
        else if (ch === "}") { depth--; json += ch; if (depth === 0) break; continue; }
        json += ch;
      }
      json = json.replace(/:undefined\b/gi, ":null");
      try {
        const data = JSON.parse(json);
        const pdp = data?.pdpReducer?.pdpData;
        const priceData = data?.pdpPriceReducer?.pdpPriceData;
        if (priceData?.sellingPrice?.value) result.currentPrice = cleanPrice(priceData.sellingPrice.value);
        if (priceData?.mrp?.value) result.originalPrice = cleanPrice(priceData.mrp.value);
        const attributes = pdp?.attributes || data?.product?.attributes || [];
        for (const attr of attributes) {
          const label = (attr.label || attr.name || "").toLowerCase().trim();
          const value = attr.value || "";
          if (label && value) {
            const field = mapSpecLabel(label);
            if (field && !result[field]) result[field] = value;
          }
        }
        // Also try JAX (JSON) attributes from product object
        const jaxData = data?.jaxReducer?.jaxData || data?.product;
        if (jaxData?.specifications) {
          for (const [key, val] of Object.entries(jaxData.specifications)) {
            if (val && !result[key]) result[key] = String(val);
          }
        }
      } catch {}
    }
  }

  // Map extracted fields into top-level result keys (same mapping)
  const specFieldMap = {
    screenSize: "screenSize", displayTechnology: "displayTechnology", resolution: "resolution",
    refreshRate: "refreshRate", hdrSupport: "hdrSupport", operatingSystem: "operatingSystem",
    processor: "processor", ram: "ram", storage: "storage", audioOutput: "audioOutput",
    speakerConfig: "speakerConfig", hdmiPorts: "hdmiPorts", usbPorts: "usbPorts",
    wifi: "wifi", bluetooth: "bluetooth", chromecastAirplay: "chromecastAirplay",
    voiceAssistant: "voiceAssistant", powerConsumption: "powerConsumption",
    wallMountSupport: "wallMountSupport", dimensions: "dimensions", weight: "weight",
    warranty: "warranty", series: "series", color: "color", modelNumber: "modelNumber",
    processorGeneration: "processorGeneration", gpu: "gpu", ramType: "ramType",
    ramExpandable: "ramExpandable", storageType: "storageType", displaySize: "displaySize",
    displayType: "displayType", brightness: "brightness", keyboard: "keyboard",
    webcam: "webcam", battery: "battery", fastCharging: "fastCharging", ports: "ports",
    model: "model", chipset: "chipset", rearCamera: "rearCamera", frontCamera: "frontCamera",
    wirelessCharging: "wirelessCharging", simType: "simType", g5Support: "g5Support",
    fingerprintSensor: "fingerprintSensor", faceUnlock: "faceUnlock", ipRating: "ipRating",
    applianceType: "applianceType", power: "power", tempSettings: "tempSettings",
    speedSettings: "speedSettings", plateMaterial: "plateMaterial", bladeMaterial: "bladeMaterial",
    runtime: "runtime", chargingTime: "chargingTime", cordLength: "cordLength",
    waterproof: "waterproof", attachments: "attachments",
    capacity: "capacity", loadingType: "loadingType", washPrograms: "washPrograms",
    spinSpeed: "spinSpeed", drumMaterial: "drumMaterial",
    doorType: "doorType", frostType: "frostType", compressorType: "compressorType",
    shelfMaterial: "shelfMaterial", energyRating: "energyRating",
    connectivity: "connectivity", batteryLife: "batteryLife", noiseCancellation: "noiseCancellation",
    waterResistance: "waterResistance", driverUnit: "driverUnit",
    sensor: "sensor", zoom: "zoom", megapixel: "megapixel", compatibility: "compatibility",
  };
  for (const [from, to] of Object.entries(specFieldMap)) {
    if (result[from] && !result[to]) result[to] = result[from];
  }

  result.rating = $("[data-testid='rating'], .rating, .star-rating").first().text().trim();
  result.reviewCount = $("[data-testid='reviewCount'], .review-count").first().text().trim();
  result.availability = $("[data-testid='availability'], .in-stock, .out-of-stock").first().text().trim();
  return result;
}

async function cheerioLoad(html) {
  const { load } = await import("cheerio");
  return load(html);
}

function parsePrice(text) {
  if (!text) return null;
  const cleaned = text.replace(/[^0-9.]/g, "");
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num;
}

class DetailQueue {
  constructor() {
    this.queue = [];
    this.active = 0;
    this.results = [];
  }

  add(canonicalProduct, storeItems) {
    for (const item of storeItems) {
      this.queue.push({ canonicalProduct, storeItem: item });
    }
  }

  async processAll(category) {
    info("DETAIL", `Processing ${this.queue.length} detail pages (max ${MAX_CONCURRENT} concurrent)`);
    const promises = [];
    for (let i = 0; i < Math.min(MAX_CONCURRENT, this.queue.length); i++) {
      promises.push(this._worker(category));
    }
    await Promise.all(promises);
    info("DETAIL", `Completed ${this.results.length}/${this.queue.length} detail extractions`);
    return this.results;
  }

  async _worker(category) {
    while (this.queue.length > 0) {
      const job = this.queue.shift();
      this.active++;
      try {
        const result = await this._extractSingle(job, category);
        if (result) this.results.push(result);
      } catch (err) {
        warn("DETAIL", `Worker error: ${err.message}`);
      } finally {
        this.active--;
      }
    }
  }

  async _extractSingle({ canonicalProduct, storeItem }, category) {
    const store = identifyStore(storeItem.url);
    const extractor = STORE_DETAIL_EXTRACTORS[store];
    if (!extractor) {
      warn("DETAIL", `No extractor for store: ${storeItem.url?.slice(0, 50)}`);
      return null;
    }

    info("DETAIL", `Extracting: ${storeItem.name?.slice(0, 40)} (${store})`);

    let html;
    try {
      html = await renderedHTML(storeItem.url, "", DETAIL_TIMEOUT);
    } catch (err) {
      warn("DETAIL", `Playwright failed for ${storeItem.url?.slice(0, 50)}: ${err.message}`);
      await saveDebugArtifact(category, storeItem.name?.slice(0, 30), store, storeItem.url, null, null);
      return null;
    }

    if (!html || html.length < 100) {
      warn("DETAIL", `Empty HTML for ${storeItem.url?.slice(0, 50)}`);
      return null;
    }

    const extracted = await extractor(html, storeItem.url);
    // Normalize identifiers (UPC/EAN/GTIN -> clean digits)
    const { normalizeIdentifiers } = await import("./specMapper.js");
    normalizeIdentifiers(extracted);
    if (!extracted.name && !extracted.currentPrice) {
      warn("DETAIL", `Failed to extract title/price from ${storeItem.url?.slice(0, 50)}`);
      await takeScreenshot(storeItem.url, `${category}-${store}`);
      return null;
    }

    // Update store subdocument in CanonicalProduct
    try {
      const canonical = await CanonicalProduct.findById(canonicalProduct.id || canonicalProduct._id);
      if (!canonical) return null;

      const storeIdx = canonical.stores.findIndex(s => s.store === store);
      if (storeIdx < 0) return null;

      if (extracted.name) canonical.stores[storeIdx].name = extracted.name;
      if (extracted.currentPrice) canonical.stores[storeIdx].currentPrice = extracted.currentPrice;
      if (extracted.originalPrice) canonical.stores[storeIdx].originalPrice = extracted.originalPrice;
      if (extracted.imageUrl) canonical.stores[storeIdx].image = extracted.imageUrl;
      if (extracted.rating) canonical.stores[storeIdx].rating = parseFloat(extracted.rating) || 0;
      if (extracted.reviewCount) canonical.stores[storeIdx].reviews = parseInt(extracted.reviewCount) || 0;
      if (extracted.availability) {
        canonical.stores[storeIdx].availability = extracted.availability !== "out of stock" && extracted.availability !== "Currently unavailable";
      }
      canonical.stores[storeIdx].lastUpdated = new Date();

      // Save extracted specs to canonical specifications with merge + logging
      const STORE_SPEC_PRIORITY = { amazon: 3, flipkart: 2, croma: 1 };
      const newStoreRank = STORE_SPEC_PRIORITY[store] || 0;
      const ALL_SPEC_FIELDS = [
        "brand", "modelNumber", "series", "color", "weight", "dimensions", "warranty",
        "screenSize", "displayTechnology", "resolution", "refreshRate", "hdrSupport",
        "operatingSystem", "processor", "ram", "storage", "audioOutput", "speakerConfig",
        "hdmiPorts", "usbPorts", "wifi", "bluetooth", "chromecastAirplay", "voiceAssistant",
        "powerConsumption", "wallMountSupport",
        "processorGeneration", "gpu", "ramType", "ramExpandable", "storageType",
        "displaySize", "displayType", "brightness", "keyboard", "webcam", "battery",
        "fastCharging", "ports",
        "model", "chipset", "rearCamera", "frontCamera", "wirelessCharging",
        "simType", "g5Support", "fingerprintSensor", "faceUnlock", "ipRating",
        "applianceType", "power", "tempSettings", "speedSettings",
        "plateMaterial", "bladeMaterial", "runtime", "chargingTime",
        "cordLength", "waterproof", "attachments",
        "capacity", "loadingType", "washPrograms", "spinSpeed", "drumMaterial",
        "doorType", "frostType", "compressorType", "shelfMaterial", "energyRating",
        "connectivity", "batteryLife", "noiseCancellation", "waterResistance",
        "driverUnit", "sensor", "zoom", "megapixel", "compatibility",
      ];
      const specLog = [];
      const mergeLog = [];
      for (const field of ALL_SPEC_FIELDS) {
        const newVal = extracted[field];
        const oldVal = canonical.specifications[field];
        if (newVal) specLog.push(field + " ✓");
        else specLog.push(field + " ✗");

        if (newVal && !oldVal) {
          canonical.specifications[field] = newVal;
          mergeLog.push(field + " -> " + store);
        } else if (newVal && oldVal && newVal !== oldVal) {
          // Both exist and differ: prefer higher-priority store's value
          const oldStore = canonical.specifications._source?.[field];
          const oldStoreRank = oldStore ? (STORE_SPEC_PRIORITY[oldStore] || 0) : 0;
          if (newStoreRank > oldStoreRank) {
            canonical.specifications[field] = newVal;
            mergeLog.push(field + " -> " + store + " (overrides " + (oldStore || "initial") + ")");
          }
        }
      }
      // Update _source tracking (which store contributed each spec field)
      if (Object.keys(extracted).some(k => ALL_SPEC_FIELDS.includes(k) && extracted[k])) {
        if (!canonical.specifications._source) canonical.specifications._source = {};
        for (const field of ALL_SPEC_FIELDS) {
          if (extracted[field]) {
            const oldStore = canonical.specifications._source[field];
            const oldStoreRank = oldStore ? (STORE_SPEC_PRIORITY[oldStore] || 0) : 0;
            if (newStoreRank >= oldStoreRank) {
              canonical.specifications._source[field] = store;
            }
          }
        }
        canonical.markModified('specifications');
      }
      info("DETAIL", "Specifications extracted:\nStore: " + store + "\n" + specLog.join("\n"));
      if (mergeLog.length > 0) {
        info("DETAIL", "Specifications merged:\n" + mergeLog.join("\n"));
      }

      // Save top-level identifiers (SKU, UPC, GTIN, modelNumber)
      const idFields = { modelNumber: "modelNumber", sku: "sku", mpn: "mpn", upc: "upc", gtin: "gtin", ean: "ean", isbn: "isbn" };
      for (const [extractKey, canonicalKey] of Object.entries(idFields)) {
        if (extracted[extractKey] && !canonical[canonicalKey]) {
          canonical[canonicalKey] = extracted[extractKey];
          info("DETAIL", `Identifier ${canonicalKey} -> ${store}: ${extracted[extractKey]}`);
        }
      }

      // Recalculate cheapest price
      const prices = canonical.stores.map(s => s.currentPrice).filter(p => Number.isFinite(p) && p > 0);
      if (prices.length) {
        canonical.cheapestPrice = Math.min(...prices);
        canonical.cheapestStore = canonical.stores.find(s => s.currentPrice === canonical.cheapestPrice)?.store || "";
      }

      canonical.markModified("stores");
      await canonical.save();

      // Record price history (only if valid price extracted)
      if (extracted.currentPrice && extracted.currentPrice > 0) {
        await updatePriceHistory(canonical._id, {
          store,
          currentPrice: extracted.currentPrice,
        });
      }
    } catch (err) {
      warn("DETAIL", `DB update failed for ${storeItem.url?.slice(0, 50)}: ${err.message}`);
    }

    return { canonicalProductId: canonicalProduct.id || canonicalProduct._id, store, extracted };
  }
}

export { DetailQueue, STORE_DETAIL_EXTRACTORS, identifyStore };
