export function detectStore(url) {
  if (/amazon\.(in|com)/i.test(url)) return "amazon";
  if (/flipkart\.com/i.test(url)) return "flipkart";
  if (/croma\.com/i.test(url)) return "croma";
  return null;
}

export function extractProductId(url) {
  const store = detectStore(url);
  if (!store) return null;

  if (store === "amazon") {
    const m = url.match(/\/dp\/([A-Z0-9]{10})/);
    if (m) return { store, id: m[1], type: "asin" };
    const m2 = url.match(/\/product\/([A-Z0-9]{10})/);
    if (m2) return { store, id: m2[1], type: "asin" };
    return null;
  }

  if (store === "flipkart") {
    const m = url.match(/\/p\/([^/?]+)/);
    if (m) return { store, id: m[1], type: "sku" };
    return null;
  }

  if (store === "croma") {
    const m = url.match(/\/p\/([^/?]+)/);
    if (m) return { store, id: m[1], type: "sku" };
    return null;
  }

  return null;
}

export function extractSearchTerms(url) {
  const store = detectStore(url);
  if (!store) return null;

  if (store === "amazon") {
    const m = url.match(/\/dp\/([A-Z0-9]{10})/);
    if (m) return { store, search: m[1], byAsin: true };
    const m2 = url.match(/\/product\/([A-Z0-9]{10})/);
    if (m2) return { store, search: m2[1], byAsin: true };
    return null;
  }

  return null;
}
