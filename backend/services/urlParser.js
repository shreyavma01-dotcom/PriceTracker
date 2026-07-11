const STORE_PATTERNS = {
  amazon: [/amazon\.(in|com|co\.uk|de|fr|it|es|ca|com\.au|jp|cn)/i],
  flipkart: [/flipkart\.com/i],
  croma: [/croma\.com/i],
};

export function detectStore(url) {
  if (!url) return null;
  for (const [store, patterns] of Object.entries(STORE_PATTERNS)) {
    for (const pattern of patterns) {
      if (pattern.test(url)) return store;
    }
  }
  return null;
}

export function extractSearchTerms(url) {
  if (!url) return { search: "", byAsin: false };
  const asinMatch = url.match(/\/(?:dp|product|gp\/product)\/([A-Z0-9]{10})(?:[/?]|$)/i);
  if (asinMatch) return { search: asinMatch[1].toUpperCase(), byAsin: true };
  const path = url.split("?")[0];
  const segments = path.split("/").filter(Boolean);
  const last = segments[segments.length - 1]?.replace(/[_-]/g, " ") || "";
  return { search: decodeURIComponent(last).slice(0, 80), byAsin: false };
}
