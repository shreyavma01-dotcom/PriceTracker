import { cleanModelNumber } from "../validators/identifierValidator.js";

export function normalizeProduct(raw) {
  if (!raw) return null;
  const p = { ...raw };

  p.name = cleanName(p.name || "");
  p.brand = cleanBrand(p.brand || "");
  p.manufacturer = cleanBrand(p.manufacturer || "");
  p.series = cleanText(p.series || "");
  p.model = cleanText(p.model || "");
  p.modelNumber = cleanModelNumber(p.modelNumber || "");
  p.category = cleanText(p.category || "Uncategorized");
  p.subCategory = cleanText(p.subCategory || "");
  p.store = (p.store || "").toLowerCase().trim();
  p.currentPrice = parseFloat(p.currentPrice) || 0;
  p.originalPrice = parseFloat(p.originalPrice) || p.currentPrice;
  p.discount = p.discount || (p.originalPrice > p.currentPrice ? Math.round(((p.originalPrice - p.currentPrice) / p.originalPrice) * 100) : 0);
  p.currency = "INR";

  p.processor = cleanProcessor(p.processor || "");
  p.gpu = cleanGPU(p.gpu || "");
  p.ram = cleanRAM(p.ram || "");
  p.storage = cleanStorage(p.storage || "");
  p.ssd = cleanStorage(p.ssd || "");
  p.hdd = cleanStorage(p.hdd || "");
  p.screenSize = cleanScreenSize(p.screenSize || "");
  p.resolution = cleanResolution(p.resolution || "");
  p.refreshRate = cleanRefreshRate(p.refreshRate || "");
  p.touchScreen = typeof p.touchScreen === "boolean" ? p.touchScreen : (p.touchScreen || "").toLowerCase().includes("yes");
  p.panelType = cleanText(p.panelType || "");
  p.os = cleanOS(p.os || "");
  p.battery = cleanBattery(p.battery || "");
  p.batteryCapacity = cleanBatteryCapacity(p.batteryCapacity || "");
  p.batteryLife = cleanText(p.batteryLife || "");
  p.camera = cleanText(p.camera || "");
  p.ports = cleanText(p.ports || "");
  p.connectivity = cleanText(p.connectivity || "");
  p.bluetooth = cleanBluetooth(p.bluetooth || "");
  p.wifi = cleanWifi(p.wifi || "");
  p.network = cleanText(p.network || "");
  p.weight = cleanWeight(p.weight || "");
  p.dimensions = cleanDimensions(p.dimensions || "");
  p.material = cleanText(p.material || "");
  p.color = cleanColor(p.color || "");
  p.features = (p.features || []).map(f => cleanText(f)).filter(Boolean);
  p.warranty = cleanText(p.warranty || "");

  p.upc = cleanCode(p.upc || "");
  p.ean = cleanCode(p.ean || "");
  p.gtin = cleanCode(p.gtin || "");
  p.mpn = cleanCode(p.mpn || "");
  p.sku = cleanCode(p.sku || "");

  p.seller = cleanText(p.seller || "");
  p.delivery = cleanText(p.delivery || "");
  p.image = p.image || "";
  p.images = (p.images || []).filter(Boolean);
  p.rating = parseFloat(p.rating) || 0;
  p.reviewCount = parseInt(p.reviewCount) || 0;
  p.inStock = p.inStock !== false;
  p.isActive = true;

  p.url = (p.url || "").trim().split("?")[0];
  p.storeProductId = p.asin || p.sku || p.storeProductId || "";

  return p;
}

function cleanText(v) {
  if (!v) return "";
  return v.replace(/\s+/g, " ").trim();
}

function cleanName(v) {
  return v.replace(/\s+/g, " ").trim().replace(/['']/g, "'").replace(/[""]/g, '"');
}

function cleanBrand(v) {
  if (!v) return "";
  return v.replace(/^Visit the\s+/i, "").replace(/\s+Store$/i, "").replace(/[^a-z0-9 .&-]/gi, "").trim();
}

// Uses shared validator from validators/identifierValidator.js - imported above

function cleanProcessor(v) {
  if (!v) return "";
  let s = v.toLowerCase().trim();
  s = s.replace(/®|™|©/g, "");
  s = s.replace(/\b(processor|intel|amd)\b/gi, "");
  s = s.replace(/\b(series|generation|gen)\b/gi, "");
  s = s.replace(/\b(\d+)(?:nd|rd|th|st)\b/gi, "$1");
  s = s.replace(/\b(up to)\b/gi, "");
  s = s.replace(/\s+/g, " ").trim();
  return s || v.toLowerCase().replace(/[^a-z0-9\s]/g, "").replace(/\s+/g, " ").trim();
}

function cleanGPU(v) {
  if (!v) return "";
  let s = v.toLowerCase().trim();
  s = s.replace(/\s+/g, " ").trim();
  s = s.replace(/(laptop\s*)?gpu$/i, "").trim();
  s = s.replace(/\s+/g, "").trim();
  return s;
}

function cleanRAM(v) {
  if (!v) return "";
  const m = v.match(/(\d+)\s*(?:GB|MB)/i);
  if (m) return m[1];
  return v.replace(/[^0-9]/g, "");
}

function cleanStorage(v) {
  if (!v) return "";
  const m = v.match(/(\d+)\s*(?:GB|TB)/i);
  if (m) {
    let val = parseInt(m[1]);
    if (v.toUpperCase().includes("TB")) val *= 1024;
    return val.toString();
  }
  return v.replace(/[^0-9]/g, "");
}

function cleanScreenSize(v) {
  if (!v) return "";
  const m = v.match(/([\d.]+)\s*(?:inch|inches|"|cm)?/i);
  if (m) {
    let val = parseFloat(m[1]);
    if (v.toLowerCase().includes("cm") || val < 10) {
      val = Math.round(val / 2.54);
    }
    return val.toString();
  }
  return v.replace(/[^0-9.]/g, "");
}

function cleanResolution(v) {
  if (!v) return "";
  let s = v.toLowerCase().trim();
  const resMap = { "4k": "3840x2160", "8k": "7680x4320", "fhd": "1920x1080", "hd": "1280x720", "uhd": "3840x2160", "qhd": "2560x1440" };
  for (const [k, val] of Object.entries(resMap)) {
    if (s.includes(k)) return val;
  }
  const m = s.match(/(\d{3,4})\s*[x×*]\s*(\d{3,4})/);
  if (m) return `${m[1]}x${m[2]}`;
  return s;
}

function cleanRefreshRate(v) {
  if (!v) return "";
  const m = v.match(/(\d+)\s*(?:Hz|hz)/i);
  if (m) return m[1] + "Hz";
  return v.replace(/[^0-9]/g, "") + "Hz";
}

function cleanOS(v) {
  if (!v) return "";
  let s = v.toLowerCase().trim();
  s = s.replace(/®|™/g, "");
  s = s.replace(/\s+/g, " ").trim();
  return s;
}

function cleanBattery(v) {
  if (!v) return "";
  return v.replace(/\s+/g, " ").trim();
}

function cleanBatteryCapacity(v) {
  if (!v) return "";
  const m = v.match(/(\d+)\s*(?:Wh|mAh|mah|WH)/i);
  if (m) return m[1] + (v.includes("mAh") || v.includes("mah") ? "mAh" : "Wh");
  return v.replace(/[^0-9]/g, "") + "mAh";
}

function cleanBluetooth(v) {
  if (!v) return "";
  const m = v.match(/(\d+\.?\d*)/);
  if (m) return "Bluetooth " + m[1];
  return v.includes("Yes") || v.includes("yes") ? "Yes" : v.trim();
}

function cleanWifi(v) {
  if (!v) return "";
  let s = v.toLowerCase().trim();
  s = s.replace(/®|™/g, "");
  s = s.replace(/\s+/g, " ").trim();
  return s;
}

function cleanWeight(v) {
  if (!v) return "";
  const m = v.match(/([\d.]+)\s*(kg|g|lbs?|pounds?)/i);
  if (m) return parseFloat(m[1]) + m[2].toLowerCase();
  return v.replace(/[^0-9.kg lbs]/gi, "").trim();
}

function cleanDimensions(v) {
  if (!v) return "";
  return v.replace(/\s+/g, " ").trim().toLowerCase();
}

function cleanColor(v) {
  if (!v) return "";
  let s = v.toLowerCase().trim();
  s = s.replace(/\(.*?\)/g, "").trim();
  return s;
}

function cleanCode(v) {
  if (!v) return "";
  return v.trim().toUpperCase();
}
