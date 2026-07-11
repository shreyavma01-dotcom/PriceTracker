const BRAND_ALIASES = {
  hp: "hp", "hewlett-packard": "hp", "hewlettpackard": "hp",
  lenovo: "lenovo", ibm: "lenovo",
  google: "google", "google pixel": "google",
  realme: "realme", "real me": "realme",
  infinix: "infinix", "x-os": "infinix",
  apple: "apple", "macintosh": "apple",
  samsung: "samsung", "samsung electronics": "samsung",
  dell: "dell", "dell technologies": "dell",
  asus: "asus", "asus tek": "asus",
  acer: "acer", "acer inc": "acer",
  msi: "msi", "micro-star": "msi",
  nikon: "nikon", "nikon corporation": "nikon",
  canon: "canon", "canon inc": "canon",
  sony: "sony", "sony corporation": "sony",
  lg: "lg", "lg electronics": "lg",
  panasonic: "panasonic", "matsushita": "panasonic",
  toshiba: "toshiba", "tcl": "tcl",
  xiaomi: "xiaomi", "mi": "xiaomi", "redmi": "xiaomi", "poco": "xiaomi",
  oneplus: "oneplus", "oppo": "oppo", "vivo": "vivo",
  motorola: "motorola", "moto": "motorola",
  nokia: "nokia", "blackberry": "blackberry",
  microsoft: "microsoft", "microsoft surface": "microsoft",
  adobe: "adobe", "amd": "amd", "intel": "intel",
  nvidia: "nvidia", "gigabyte": "gigabyte", "zotac": "zotac",
  seagate: "seagate", "western digital": "wd", "wd": "wd", "sandisk": "sandisk",
  corsair: "corsair", "kingston": "kingston", "crucial": "crucial",
  "logitech": "logitech", "roccat": "roccat", "razer": "razer",
  jbl: "jbl", "bose": "bose", "sennheiser": "sennheiser",
  "boat": "boat", "noise": "noise", "ptron": "ptron",
  puma: "puma", "nike": "nike", "adidas": "adidas", "reebok": "reebok",
  levis: "levis", "uspa": "uspa", "wrangler": "wrangler",
};

export function resolveBrand(b) {
  if (!b) return "";
  return BRAND_ALIASES[b.toLowerCase().replace(/[^a-z0-9]/g, "")] || b.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function brandsMatch(b1, b2) {
  if (!b1 || !b2) return true;
  return resolveBrand(b1) === resolveBrand(b2);
}

export function normalizeValue(v) {
  if (!v) return "";
  return v.toLowerCase().replace(/[^a-z0-9.]/g, "").trim();
}

export function stripNonNumeric(v) {
  if (!v) return "";
  return v.replace(/[^0-9.]/g, "");
}

export function extractNumeric(v) {
  if (!v) return NaN;
  return parseFloat(v.replace(/[^0-9.]/g, ""));
}

export function numericTolerance(a, b, tolerance = 0.5) {
  if (!a || !b) return true;
  const na = extractNumeric(a);
  const nb = extractNumeric(b);
  if (isNaN(na) || isNaN(nb)) return false;
  return Math.abs(na - nb) <= tolerance;
}

export function jaccardSimilarity(a, b) {
  if (!a || !b) return 0;
  const sa = new Set(a.toLowerCase().split(/\s+/).filter(w => w.length > 2));
  const sb = new Set(b.toLowerCase().split(/\s+/).filter(w => w.length > 2));
  if (sa.size === 0 || sb.size === 0) return 0;
  let inter = 0;
  for (const w of sa) if (sb.has(w)) inter++;
  const union = sa.size + sb.size - inter;
  return union > 0 ? inter / union : 0;
}

export function normalizeUnits(v) {
  if (!v) return v;
  let s = v.replace(/\bCentimeters?\b/gi, "cm");
  s = s.replace(/\b(\d+(?:\.\d+)?)\s*cm\b/gi, (m, n) => (parseFloat(n) / 2.54).toFixed(0) + "inch");
  s = s.replace(/\b(\d+(?:\.\d+)?)\s*TB\b/gi, (m, n) => parseFloat(n) * 1024 + "GB");
  s = s.replace(/\b(\d+(?:\.\d+)?)\s*GB\b/gi, (m, n) => n + "GB");
  s = s.replace(/\b(\d+(?:\.\d+)?)\s*mAh\b/gi, (m, n) => n + "mAh");
  s = s.replace(/\s+/g, "");
  return s;
}

export function resolutionMatch(a, b) {
  if (!a || !b) return true;
  const parse = (r) => {
    const m = r.match(/(\d{3,4})\s*[x×*]\s*(\d{3,4})/i);
    return m ? [parseInt(m[1]), parseInt(m[2])] : null;
  };
  const pa = parse(a);
  const pb = parse(b);
  if (!pa || !pb) return normalizeValue(a) === normalizeValue(b);
  return pa[0] === pb[0] && pa[1] === pb[1];
}

const UNIT_NORMALIZATIONS = [
  { re: /(\d+(?:\.\d+)?)\s*cm\b/gi, fn: (m, n) => (parseFloat(n) / 2.54).toFixed(0) + 'inch' },
  { re: /(\d+(?:\.\d+)?)\s*TB\b/gi, fn: (m, n) => parseFloat(n) * 1024 + 'GB' },
  { re: /(\d+(?:\.\d+)?)\s*[Gg]igahertz\b/gi, fn: (m, n) => n + 'GHz' },
  { re: /(\d+(?:\.\d+)?)\s*[Mm]egahertz\b/gi, fn: (m, n) => n + 'MHz' },
  { re: /\b([MF])\s*[Bb]ps\b/gi, fn: (m, p) => p + 'bps' },
];

export function normalizeSpecValue(v) {
  if (!v) return "";
  let s = v.toLowerCase().replace(/[^a-z0-9.]/g, "").trim();
  for (const { re, fn } of UNIT_NORMALIZATIONS) {
    s = s.replace(re, fn);
  }
  return s;
}

export function normalizeModelNumber(v) {
  if (!v) return "";
  return v.replace(/[\s-_]+/g, "").toUpperCase().trim();
}

export function normalizeScreenSize(v) {
  if (!v) return "";
  const n = extractNumeric(v);
  if (isNaN(n)) return v;
  if (n < 10) return (n * 2.54).toFixed(0) + "inch";
  return n.toFixed(0) + "inch";
}

export function normalizeResolution(v) {
  if (!v) return "";
  let r = v.replace(/\s+/g, "").toLowerCase();
  r = r.replace(/\bhd\b/gi, "720p");
  r = r.replace(/\bfhd\b/gi, "1080p");
  r = r.replace(/\buhd\b/gi, "2160p");
  r = r.replace(/\b4k\b/gi, "2160p");
  r = r.replace(/\b8k\b/gi, "4320p");
  return r;
}

export function normalizeColor(v) {
  if (!v) return "";
  const map = {
    "blk": "black", "wht": "white", "gry": "grey", "blu": "blue", "grn": "green",
    "rd": "red", "ylw": "yellow", "pnk": "pink", "prpl": "purple", "brn": "brown",
    "org": "orange", "gld": "gold", "slv": "silver", "navy": "navy",
    "moonlight": "grey", "starlight": "white", "midnight": "black",
    "spacegray": "grey", "space grey": "grey", "silver": "silver", "gold": "gold",
    "rosegold": "rosegold", "rose gold": "rosegold",
  };
  const k = v.toLowerCase().replace(/[^a-z]/g, "");
  return map[k] || v.toLowerCase().trim();
}

export function extractGeneration(text) {
  if (!text) return "";
  let m = text.match(/iPhone\s+(\d+)\b/i);
  if (m) return m[1];
  m = text.match(/Galaxy\s+([A-Z])\s*(\d+)\b/i);
  if (m) return m[1] + m[2];
  m = text.match(/MacBook\s+(?:Air|Pro)\s+M(\d+)\b/i);
  if (m) return "M" + m[1];
  m = text.match(/Pixel\s+(\d+)\b/i);
  if (m) return m[1];
  m = text.match(/Series\s+(\d+)\b/i);
  if (m) return "S" + m[1];
  m = text.match(/(\d+)(?:st|nd|rd|th)\s+Gen\b/i);
  if (m) return m[1];
  return "";
}

export function normalizeWeight(v) {
  if (!v) return "";
  const n = extractNumeric(v);
  if (isNaN(n)) return v;
  if (/kg/i.test(v)) return n + "kg";
  if (/g\b/i.test(v)) return n + "g";
  if (/lbs?/i.test(v)) return n + "lb";
  if (n > 100) return n + "g";
  return n + "kg";
}

export function normalizeDimensions(v) {
  if (!v) return "";
  return v.replace(/\s+/g, "").toLowerCase();
}
