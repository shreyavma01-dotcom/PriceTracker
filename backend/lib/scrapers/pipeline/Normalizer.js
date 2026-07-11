const MARKETING_WORDS = [
  "latest", "new", "premium", "offer", "sale", "best seller",
  "2024", "2025", "2026", "2023",
  "ai powered", "ai pc", "online only", "free delivery",
  "discount", "special offer", "great deal", "limited edition",
  "copilot", "mso", "microsoft office", "ms office",
  "exclusive", "bestseller", "hot", "trending",
  "special price", "combo", "bundle",
  "fast shipping", "free shipping",
  "best price", "price drop", "smart choice",
];

export function removeMarketingWords(text) {
  if (!text) return "";
  let s = text.toString();
  for (const w of MARKETING_WORDS) {
    const regex = new RegExp("\\b" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "gi");
    s = s.replace(regex, " ");
  }
  return s.replace(/\s+/g, " ").trim();
}

export function normalizeModelNumber(value) {
  if (!value) return "";
  const cleaned = removeMarketingWords(value.toString());
  return cleaned.toUpperCase().replace(/[\s-_]+/g, "").replace(/[^A-Z0-9]/g, "");
}

export function normalizeRAM(value) {
  if (!value) return { amount: 0, unit: "GB", full: "" };
  const s = value.toString().toLowerCase().trim();
  const m = s.match(/(\d+)\s*(gb|tb)\s*(.*)/);
  if (m) {
    let amount = parseInt(m[1]);
    const unit = m[2].toUpperCase();
    const extra = m[3].trim();
    if (unit === "TB") amount *= 1024;
    return { amount, unit: "GB", full: extra || "GB", raw: s };
  }
  const m2 = s.match(/(\d+)\s*(?:gb|tb)/);
  if (m2) return { amount: parseInt(m2[1]), unit: "GB", full: "", raw: s };
  return { amount: 0, unit: "GB", full: "", raw: s };
}

export function normalizeStorage(value) {
  if (!value) return { amount: 0, unit: "GB", type: "", full: "" };
  const s = value.toString().toLowerCase().trim();
  const m = s.match(/(\d+)\s*(tb|gb)\s*(ssd|hdd|nvme|emmc|storage|rom|pcie)?\s*/i);
  if (m) {
    let amount = parseInt(m[1]);
    const unit = m[2].toUpperCase();
    const type = (m[3] || "").toLowerCase();
    if (unit === "TB") amount *= 1024;
    return { amount, unit: "GB", type, full: s };
  }
  const m2 = s.match(/(ssd|hdd|nvme)\s*(\d+)\s*(tb|gb)?/i);
  if (m2) {
    const type = m2[1].toLowerCase();
    let amount = parseInt(m2[2]);
    const unit = (m2[3] || "GB").toUpperCase();
    if (unit === "TB") amount *= 1024;
    return { amount, unit: "GB", type, full: s };
  }
  const m3 = s.match(/(\d+)\s*(tb|gb)/);
  if (m3) {
    let amount = parseInt(m3[1]);
    const unit = m3[2].toUpperCase();
    if (unit === "TB") amount *= 1024;
    return { amount, unit: "GB", type: "", full: s };
  }
  return { amount: 0, unit: "GB", type: "", full: "", raw: s };
}

export function normalizeScreenSize(value) {
  if (!value) return { value: 0, unit: "inch", full: "" };
  const s = value.toString().toLowerCase().trim();
  let m = s.match(/(\d+[.]?\d*)\s*cm\s*[(\[]?\s*(\d+[.]?\d*)\s*(?:inch|"|inches)/);
  if (m) return { value: parseFloat(m[2]), unit: "inch", full: s };
  m = s.match(/(\d+[.]?\d*)\s*(?:inch|"|inches)/);
  if (m) return { value: parseFloat(m[1]), unit: "inch", full: s };
  m = s.match(/(\d+[.]?\d*)\s*cm/);
  if (m) return { value: Math.round((parseFloat(m[1]) / 2.54) * 10) / 10, unit: "inch", full: s };
  return { value: 0, unit: "inch", full: s };
}

const CPU_PATTERNS = [
  { name: "Intel Core Ultra", regex: /(?:intel\s+)?core\s+ultra\s+([579])\s*-?\s*(\d{3,5}[a-z0-9]*)?/i, build: (m) => { const family = "Core Ultra " + m[1]; const model = m[2] || ""; const gen = model ? parseInt(model[0]) + "th Gen" : ""; return { brand: "Intel", family, model, generation: gen, full: "Intel " + family + (model ? " " + model : "") }; } },
  { name: "Intel Core i", regex: /(?:intel\s+)?core\s+i([3579])\s*-?\s*(\d{4,5}[a-z0-9]*)?/i, build: (m) => { const family = "Core i" + m[1]; const model = m[2] || ""; let gen = ""; if (model) { const genNum = parseInt(model.substring(0, 2)); if (genNum >= 1 && genNum <= 14) gen = genNum + "th Gen"; } return { brand: "Intel", family, model, generation: gen, full: "Intel " + family + (model ? " " + model : "") }; } },
  { name: "Intel bare i", regex: /\bi([3579])-(\d{4,5}[a-z0-9]*)/i, build: (m) => { const family = "Core i" + m[1]; const model = m[2]; const genNum = parseInt(model.substring(0, 2)); const gen = (genNum >= 1 && genNum <= 14) ? genNum + "th Gen" : ""; return { brand: "Intel", family, model, generation: gen, full: "Intel " + family + " " + model }; } },
  { name: "AMD Ryzen AI", regex: /(?:amd\s+)?ryzen\s+ai\s+([3579])\s*(?:max\s+)?(\d{4,5}[a-z0-9]*)?/i, build: (m) => { const family = "Ryzen AI " + m[1]; const model = m[2] || ""; let gen = ""; if (model) { const genNum = parseInt(model[0]); if (genNum >= 7 && genNum <= 9) gen = genNum + "th Gen"; } return { brand: "AMD", family, model, generation: gen, full: "AMD " + family + (model ? " " + model : "") }; } },
  { name: "AMD Ryzen", regex: /(?:amd\s+)?ryzen\s+([3579])\s*(\d{4,5}[a-z0-9]*)?/i, build: (m) => { const family = "Ryzen " + m[1]; const model = m[2] || ""; let gen = ""; if (model) { const genNum = parseInt(model[0]); if (genNum >= 7 && genNum <= 9) gen = genNum + "th Gen"; } return { brand: "AMD", family, model, generation: gen, full: "AMD " + family + (model ? " " + model : "") }; } },
  { name: "Apple M", regex: /(?:apple\s+)?m([12345])\s*(pro|max|ultra)?/i, build: (m) => { const family = "M" + m[1]; const model = (m[2] || "").toLowerCase(); return { brand: "Apple", family, model, generation: "", full: "Apple " + family + (model ? " " + model : "") }; } },
  { name: "Snapdragon X", regex: /(?:snapdragon\s+)?x\s+(elite|plus)/i, build: (m) => { return { brand: "Qualcomm", family: "Snapdragon X", model: m[1], generation: m[1], full: "Snapdragon X " + m[1] }; } },
  { name: "Intel Celeron/Pentium", regex: /(?:intel\s+)?(celeron|pentium)\s*(\w+)?/i, build: (m) => { const family = m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase(); const model = m[2] || ""; return { brand: "Intel", family, model, generation: "", full: "Intel " + family + (model ? " " + model : "") }; } },
];

export function normalizeCPU(value) {
  if (!value) return { brand: "", family: "", model: "", generation: "", full: "" };
  const s = value.toString().trim();
  for (const p of CPU_PATTERNS) {
    const m = s.match(p.regex);
    if (m) return p.build(m);
  }
  return { brand: "", family: "", model: "", generation: "", full: s };
}

const GPU_PATTERNS = [
  { name: "NVIDIA RTX/GTX", regex: /(?:nvidia\s+geforce\s+|nvidia\s+)?(rtx|gtx)\s*(\d{4,5})/i, build: (m) => ({ brand: "NVIDIA", family: m[1].toUpperCase(), model: m[2], full: "NVIDIA " + m[1].toUpperCase() + " " + m[2] }) },
  { name: "NVIDIA MX", regex: /(?:nvidia\s+geforce\s+)?mx\s*(\d{3,4})/i, build: (m) => ({ brand: "NVIDIA", family: "MX", model: m[1], full: "NVIDIA MX " + m[1] }) },
  { name: "AMD Radeon", regex: /(?:amd\s+)?radeon\s*(?:rx\s+)?(\d{4,5}[a-z0-9]*)?/i, build: (m) => ({ brand: "AMD", family: "Radeon" + (m[1] ? " RX" : ""), model: m[1] || "", full: "AMD Radeon" + (m[1] ? " RX " + m[1].toUpperCase() : "") }) },
  { name: "Intel Arc/Iris/UHD", regex: /(?:intel\s+)?(arc|iris|uhd|hd)\s*(?:graphics\s+)?(\d+)?/i, build: (m) => { const family = m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase(); const model = m[2] || ""; return { brand: "Intel", family, model, full: "Intel " + family + (model ? " " + model : "") + " Graphics" }; } },
];

export function normalizeGPU(value) {
  if (!value) return { brand: "", family: "", model: "", full: "" };
  const s = value.toString().trim();
  for (const p of GPU_PATTERNS) {
    const m = s.match(p.regex);
    if (m) return p.build(m);
  }
  return { brand: "", family: "", model: "", full: s };
}

export function normalizePower(value) {
  if (!value) return { amount: 0, unit: "W", full: "" };
  const s = value.toString().toLowerCase().trim();
  const m = s.match(/(\d+)\s*w(?:att)?s?\b/i);
  if (m) return { amount: parseInt(m[1]), unit: "W", full: s };
  return { amount: 0, unit: "W", full: s };
}

export function normalizeRefreshRate(value) {
  if (!value) return "";
  const s = value.toString().toLowerCase().trim();
  const m = s.match(/(\d+)\s*hz/i);
  return m ? m[1] + "Hz" : s;
}

export function normalizeIdentifier(value) {
  if (!value) return "";
  return value.toString().trim().replace(/[\s-]+/g, "");
}

export function normalizeCapacity(value) {
  if (!value) return { amount: 0, unit: "", full: "" };
  const s = value.toString().toLowerCase().trim();
  const m = s.match(/(\d+[.]?\d*)\s*(kg|l|litre|liters|litres)/i);
  if (m) return { amount: parseFloat(m[1]), unit: m[2].toLowerCase() === "kg" ? "kg" : "L", full: s };
  const m2 = s.match(/(\d+[.]?\d*)/);
  if (m2) return { amount: parseFloat(m2[1]), unit: "", full: s };
  return { amount: 0, unit: "", full: s };
}

const COLOR_NORMALIZATION = {
  black: "black", "space gray": "gray", "space grey": "gray", midnight: "black",
  white: "white", silver: "silver", gray: "gray", grey: "gray",
  blue: "blue", navy: "blue", "midnight blue": "blue",
  red: "red", rose: "red",
  green: "green", "midnight green": "green",
  gold: "gold", "rose gold": "gold",
  purple: "purple", deep: "purple",
  pink: "pink",
  "starlight": "white",
  "graphite": "gray",
  "sierra blue": "blue",
  "alpine green": "green",
};

export function normalizeColor(value) {
  if (!value) return "";
  const s = value.toString().toLowerCase().trim();
  if (COLOR_NORMALIZATION[s]) return COLOR_NORMALIZATION[s];
  return s;
}

export function normalizeWiFiVersion(value) {
  if (!value) return "";
  const s = value.toString().toLowerCase().trim();
  const m = s.match(/wifi\s*(\d+)|wi-fi\s*(\d+)|802\.11(\w+)/i);
  if (m) {
    const v = m[1] || m[2] || m[3];
    return "WiFi " + v;
  }
  return s;
}
