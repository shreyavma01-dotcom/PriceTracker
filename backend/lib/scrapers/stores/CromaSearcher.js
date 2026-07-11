const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36";

function parsePrice(value) {
  if (!value) return 0;
  if (typeof value === "number") return value;
  if (typeof value === "object") {
    if (typeof value.value === "number") return value.value;
    if (value.formattedValue) return parsePrice(value.formattedValue);
  }
  return parseFloat(String(value).replace(/[^0-9.]/g, "")) || 0;
}

function absoluteUrl(pathOrUrl, productCode = "") {
  const codeUrl = productCode ? `https://www.croma.com/p/${productCode}` : "";
  if (!pathOrUrl) return codeUrl;
  if (pathOrUrl.startsWith("http")) {
    if (pathOrUrl.includes("croma.com")) return pathOrUrl;
    return codeUrl || pathOrUrl;
  }
  if (pathOrUrl.includes("/p/")) {
    return `https://www.croma.com${pathOrUrl.startsWith("/") ? pathOrUrl : "/" + pathOrUrl}`;
  }
  return codeUrl;
}

function normalizeProduct(item) {
  const name = item.name || item.productName || item.title || "";
  if (!name || name.length < 5) return null;

  const currentPrice = parsePrice(item.price) || parsePrice(item.pincodePrice) || parsePrice(item.mrp);
  if (!currentPrice) return null;

  const originalPrice = parsePrice(item.mrp) || currentPrice;
  const code = item.code || item.productCode || item.sku || "";
  const codeUrl = code ? `https://www.croma.com/p/${code}` : "";
  const image = item.plpImage || item.images?.[0]?.url || item.image || "";

  return {
    name,
    url: absoluteUrl(item.url, code) || codeUrl,
    image: image?.startsWith("//") ? `https:${image}` : image,
    currentPrice,
    originalPrice,
    discount: item.discount || (originalPrice > currentPrice ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100) : 0),
    rating: item.averageRating || item.finalReviewRating || 0,
    reviewCount: item.finalReviewRatingCount || item.numberOfReviews || item.numberOfRatings || 0,
    sku: code,
    storeProductId: code,
    brand: item.manufacturer || item.brand?.name || "",
    store: "croma",
  };
}

async function searchCromaApi(query, maxResults) {
  try {
    const searchQuery = `${query}:relevance:ZAStatusFlag:true:excludeOOSFlag`;
    const params = new URLSearchParams({
      query: searchQuery,
      channel: "WEB",
      channelCode: "400001",
      spellOpt: "DEFAULT",
    });

    const resp = await fetch(`https://api.croma.com/searchservices/v1/search?${params.toString()}`, {
      headers: {
        "User-Agent": UA,
        Accept: "application/json, text/plain, */*",
        "Accept-Language": "en-IN,en;q=0.9",
        Origin: "https://www.croma.com",
        Referer: `https://www.croma.com/searchB?q=${encodeURIComponent(query)}`,
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!resp.ok) return [];
    const data = await resp.json();
    const products = Array.isArray(data.products) ? data.products : Array.isArray(data.data) ? data.data : [];
    return products.map(normalizeProduct).filter(Boolean).slice(0, maxResults);
  } catch {
    return [];
  }
}

export async function searchCroma(keyword, maxResults = 10) {
  try {
    const apiResults = await searchCromaApi(keyword, maxResults);
    if (apiResults.length > 0) return { results: apiResults, status: 200 };

    const resp = await fetch(`https://www.croma.com/searchB?q=${encodeURIComponent(keyword)}`, {
      headers: { "User-Agent": UA, "Accept-Language": "en-IN,en;q=0.9", Referer: "https://www.croma.com/" },
      signal: AbortSignal.timeout(15000),
    });
    const html = await resp.text();
    const { load } = await import("cheerio");
    const $ = load(html);
    const results = [];

    $("[class*='product'], [class*='Product'], [class*='card'], [class*='Card']").slice(0, maxResults).each((i, el) => {
      const link = $(el).find("a").first();
      const name = link.text().trim() || $(el).find("[class*='title'], [class*='name']").first().text().trim() || "";
      let href = link.attr("href") || "";
      if (href && !href.startsWith("http")) href = "https://www.croma.com" + (href.startsWith("/") ? href : "/" + href);
      const img = $(el).find("img").first().attr("src") || "";
      const priceText = $(el).find("[class*='price']").first().text().replace(/[^0-9.]/g, "");
      if (name && href) results.push({ name, url: href, image: img, currentPrice: parseFloat(priceText) || 0, rating: 0, reviewCount: 0, store: "croma" });
    });

    return { results, status: resp.status };
  } catch (err) {
    return { results: [], status: 0, error: err.message };
  }
}

export async function extractCromaDetail(url) {
  const { load } = await import("cheerio");
  const { renderedHTML } = await import("../browser.js");
  try {
    const html = await renderedHTML(url, ".pdp-name, .pdp-title, .product-title, h1", 25000);
    const $ = load(html);

    let name = "", brand = "", currentPrice = 0, originalPrice = 0, image = "";
    let rating = 0, reviewCount = 0, modelNumber = "";
    let processor = "", ram = "", storage = "", screenSize = "";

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
          if (pdp) {
            if (pdp.name) name = pdp.name;
            if (pdp.brand?.name) brand = pdp.brand.name;
            const cleanPrice = (v) => parseFloat(String(v || "").replace(/[^0-9.]/g, "")) || 0;
            if (priceData?.sellingPrice?.value) currentPrice = cleanPrice(priceData.sellingPrice.value);
            if (priceData?.mrp?.value) originalPrice = cleanPrice(priceData.mrp.value);
            if (!currentPrice && pdp.price?.value) currentPrice = cleanPrice(pdp.price.value);
            if (!originalPrice && pdp.wasPrice?.value) originalPrice = cleanPrice(pdp.wasPrice.value);
            if (pdp.averageRating) rating = parseFloat(pdp.averageRating) || 0;
            if (pdp.numberOfReviews) reviewCount = parseInt(pdp.numberOfReviews) || 0;
            if (pdp.images?.length) {
              image = pdp.images.map(i => typeof i === "string" ? i : i.url || i.src || "").filter(Boolean)[0] || "";
            }
          }
          const attributes = data?.pdpReducer?.pdpData?.attributes || data?.product?.attributes || [];
          for (const attr of attributes) {
            const label = (attr.label || attr.name || "").toLowerCase().replace(/\s+/g, "");
            const value = attr.value || "";
            if (!label) continue;
            if (label.includes("processor")) processor = value;
            else if (label.includes("ram") || label.includes("memory")) ram = value;
            else if (label.includes("storage") || label.includes("harddrive") || label.includes("ssd")) storage = value;
            else if (label.includes("display") || label.includes("screen")) screenSize = value;
            else if (label.includes("colour") || label.includes("color")) color = value;
            else if (label.includes("model")) modelNumber = value;
          }
        } catch {}
      }
    }

    if (!name) name = $("h1").first().text().trim() || $(".pdp-name").first().text().trim() || $(".product-title").first().text().trim() || "";
    if (!name) return null;

    if (!currentPrice) {
      currentPrice = parseFloat($(".price, .selling-price, .pdp-price").first().text().replace(/[^0-9.]/g, "")) || 0;
    }
    if (!originalPrice) {
      originalPrice = parseFloat($(".mrp, .original-price, .strike-price").first().text().replace(/[^0-9.]/g, "")) || 0;
    }
    if (!image) image = $(".product-image img, .pdp-image img").first().attr("src") || "";

    return {
      store: "croma", url, name, brand, currentPrice, originalPrice,
      rating, reviewCount, image, modelNumber,
      processor, ram, storage, screenSize,
    };
  } catch (err) {
    return null;
  }
}
