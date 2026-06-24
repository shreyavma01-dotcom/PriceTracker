import Product from "../models/Products.js";
import PriceHistory from "../models/PriceHistory.js";
import axios from "axios";
import * as cheerio from "cheerio";

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
  Accept:
    "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "en-IN,en;q=0.9",
};

function extractPrice(text) {
  if (!text) return null;
  const parts = text.match(/₹?\s*([\d,]+)/g);
  if (!parts) return null;
  const first = parts[0].replace(/[₹\s,]/g, "");
  const num = parseFloat(first);
  return isNaN(num) ? null : num;
}

function extractRating(text) {
  if (!text) return null;
  const m = text.match(/(\d+(?:\.\d+)?)\s*out\s*of\s*5/i);
  return m ? parseFloat(m[1]) : null;
}

function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function deriveBrand(name) {
  const n = name.toLowerCase().trim();
  const brands = [
    "samsung", "apple", "boat", "xiaomi", "oneplus", "realme", "nothing",
    "oppo", "vivo", "honor", "huawei", "google pixel", "microsoft", "amazon",
    "sony", "lg", "panasonic", "philips", "bose", "jbl", "sonos", "marshall",
    "sennheiser", "skullcandy", "infinity", "mi", "redmi", "poco",
    "hp", "dell", "lenovo", "acer", "asus", "msi",
    "gigabyte", "kingston", "sandisk", "seagate", "corsair",
    "logitech", "roccat", "razer", "steelseries", "hyperx",
    "zebronics", "ant", "iball", "frontech",
    "bellavita", "mamaearth", "plum", "wow skin science",
    "nykaa", "loreal", "maybelline", "lakme", "garnier", "ponds",
    "nike", "adidas", "puma", "reebok", "under armour",
    "levis", "wrangler", "zara", "tommy hilfiger",
    "calvin klein", "spykar", "pepe jeans", "roadster", "uspa",
    "allen solly", "arrow", "van heusen", "louis philippe", "park avenue",
    "mufti", "jack & jones", "flying machine",
    "decathlon", "yonex", "cosco", "nivia",
    "htc", "motorola", "nokia", "blackberry", "micromax", "lava",
    "karbonn", "intex",
    "dyson", "kenstar", "havells", "bajaj",
    "prestige", "butterfly", "hawkins", "milton",
    "signoraware", "lifelong",
    "tata", "titan", "fastrack", "sonata",
    "casio", "fossil", "timex", "noise", "fireboltt",
    "tcl", "toshiba", "mi", "realme techlife", "croma",
  ];

  // Normalize: lower + strip special chars
  const normalized = n.replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

  // Only match at the START of the product name to avoid false positives
  for (const entry of brands) {
    const alt = entry.trim().toLowerCase();
    if (!alt) continue;
    // Check if name starts with this brand
    const pattern = alt.replace(/\s+/g, "\\s+");
    const re = new RegExp(`^${pattern}(?:\\s|\\b|,|\\(|\\[)`, "i");
    if (re.test(n)) {
      return alt.replace(/\s+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    }
  }
  return "";
}

export function deriveCategory(name) {
  const n = name.toLowerCase();
  const categories = {
    Electronics: /\b(laptop|notebook|phone|smartphone|mobile|tablet|ipad|iphone|ipod|tv|television|monitor|display|headphones?|earphones?|speakers?|soundbar|camera|webcam|smartwatch|watch|band|fitness.?band|earbuds?|earpod|airpod|charger|adapter|cables?|wire|keyboard|mouse|memory|sd.?card|microsd|micro.?sd|ssd|solid.?state|hard.?drives?|hdd|nvme|storage|usb|flash.?drives?|pen.?drives?|processor|cpu|gpu|graphics|ram|motherboard|router|modem|hub|switch|printers?|scanner|toner|ink|cartridge|intel|amd|ryzen|core.?i[3579])\b/i,
    Health: /\b(medicine|tablet|capsule|supplement|vitamin|protein|ayurvedic|health|fitness|exercise|yoga|bandage|mask|sanitizer|wellness|nutrition|gym|protein.?bar)\b/i,
    Home: /\b(furniture|sofa|couch|table|chair|bed|lamp|lighting|decor|curtain|towel|pillow|blanket|cushion|rug|cookware|utensil|container|vessel|tiffin|bottle|flask|jar|organizer|shoe.?rack|rack|shelf|cupboard|wardrobe|mirror|clock|vase|candle|sofa.?cover|bedsheet|quilt|hamper|basket|bin)\b/i,
    Fashion: /\b(shirt|t.?shirt|jeans?|denim|dress|shoes?|sneakers?|sandal|boots?|watch|bag|backpack|belt|hat|cap|jacket|coat|sweater|hoodie|trouser|pants?|shorts|suit|blazer|leather|wallet|purse|sunglass|goggle|bracelet|necklace|ring|earring)\b/i,
    Sports: /\b(sport|football|soccer|cricket|badminton|tennis|basketball|volleyball|gym|dumbbell|cycle|bicycle|skateboard|ball|racket|bat|glove|helmet|yoga.?mat|resistance.?band|treadmill|exercise|fitness|skate|swim|swimming)\b/i,
    Beauty: /\b(cream|lotion|soap|shampoo|conditioner|makeup|cosmetic|lipstick|eyeliner|foundation|serum|moisturizer|face.?wash|face.?pack|sunscreen|body.?wash|shower.?gel|nail|polish|spa)\b/i,
    Books: /\b(book|novel|journal|comic|magazine|textbook|guide|manual|diary|paperback|hardcover|kindle|ebook)\b/i,
    Grocery: /\b(food|snack|oil|rice|wheat|atta|sugar|spice|tea|coffee|biscuit|cookie|chocolate|candy|drink|juice|milk|cheese|butter|ghee|bread|noodle|pasta|sauce|pickle|honey|jam|dry.?fruit)\b/i,
    Toys: /\b(toys?|game|board.?game|puzzle|doll|lego|building.?block|action.?figure|stuffed|playset|ride.?on|tricycle|coloring|craft|kite)\b/i,
    Office: /\b(printer|paper|notebook|pen|pencil|stapler|folder|file|desk|drawer|organizer|scanner|calculator|label|tape|glue|scissor|ruler|sharpener|eraser|marker|highlighter|binder|clip|pin|stamp|envelope)\b/i,
  };
  for (const [cat, pattern] of Object.entries(categories)) {
    if (pattern.test(n)) return cat;
  }
  return "Uncategorized";
}

async function fetchAndParse(url, retries = 2) {
  for (let i = 0; i <= retries; i++) {
    try {
      const res = await axios.get(url, { headers: HEADERS, timeout: 20000 });
      return cheerio.load(res.data);
    } catch {
      if (i === retries) return null;
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
  return null;
}

// ── Amazon Scraper ──
const AMAZON_SEARCH_URLS = [
  "laptop", "mobile phone", "headphone", "smartwatch", "tv",
  "shirt", "shoe", "perfume", "book",
  "furniture", "toy", "sports shoe",
];

async function scrapeAmazon(query) {
  const results = [];
  const url = `https://www.amazon.in/s?k=${encodeURIComponent(query)}`;
  const $ = await fetchAndParse(url);
  if (!$) return results;

  $('[data-component-type="s-search-result"]').each((i, el) => {
    if (i >= 10) return false;
    try {
      const name = $(el).find("h2").first().text().trim() || $(el).find("img").first().attr("alt") || "";
      if (!name || name.length < 5) return;

      const priceEl = $(el).find(".a-price-whole");
      const priceText = priceEl.first().text().trim();
      const currentPrice = extractPrice(priceText);
      if (!currentPrice) return;

      const originalEl = $(el).find(".a-text-price span[aria-hidden]");
      const originalText = originalEl.first().text().trim();
      const originalPrice = originalText ? extractPrice(originalText) : null;

      const linkEl = $(el).find("a[href*='/dp/']").first();
      const href = linkEl.attr("href");
      const fullUrl = href?.startsWith("http") ? href : `https://www.amazon.in${href || ""}`;

      const imgEl = $(el).find("img").first();
      const image = imgEl.attr("src") || "";

      const ratingEl = $(el).find(".a-icon-alt").first();
      const ratingText = ratingEl.text().trim();
      const rating = extractRating(ratingText);

      const reviewEl = $(el).find("a[href*='/dp/']").last();
      const reviewText = reviewEl.text().trim();
      const reviewCount = parseInt(reviewText.replace(/[^0-9]/g, "")) || 0;

      const asinMatch = href?.match(/\/dp\/([A-Z0-9]{10})/);
      const asin = asinMatch ? asinMatch[1] : "";

      const badgeEl = $(el).find(".a-badge-text");
      const badgeText = badgeEl.first().text().trim();
      const discountMatch = badgeText.match(/(\d+)%/);
      const priceChange = discountMatch ? -parseInt(discountMatch[1]) : originalPrice && currentPrice < originalPrice ? Math.round((1 - currentPrice / originalPrice) * 100) : 0;

      results.push({
        name,
        url: fullUrl,
        store: "amazon",
        brand: deriveBrand(name),
        category: deriveCategory(name),
        currentPrice,
        originalPrice: originalPrice || currentPrice,
        image,
        asin,
        rating,
        reviewCount,
        priceChange,
      });
    } catch {}
  });
  return results;
}

const FLIPKART_SEARCH_URLS = ["mobile phone", "laptop", "headphone", "smartwatch", "tv", "shirt", "shoe", "perfume", "book", "furniture", "toy", "sports shoe"];

async function scrapeFlipkart(query) {
  const results = [];
  const url = `https://www.flipkart.com/search?q=${encodeURIComponent(query)}`;
  const $ = await fetchAndParse(url);
  if (!$) return results;

  $("div[data-id]").each((i, el) => {
    if (i >= 10) return false;
    try {
      // Title: try a[title] first (fashion/general), fallback to .RG5Slk (electronics)
      const titleLink = $(el).find("a[title]").first();
      const name = titleLink.attr("title")?.trim() || $(el).find(".RG5Slk").first().text().trim();
      if (!name || name.length < 5) return;

      // Price classes are consistent across all card types
      const currentPriceText = $(el).find(".hZ3P6w").first().text().trim();
      const currentPrice = extractPrice(currentPriceText);
      if (!currentPrice) return;

      const origText = $(el).find(".kRYCnD").first().text().trim();
      const originalPrice = origText ? extractPrice(origText) : null;

      // Link: use title link if available, otherwise first anchor
      const linkEl = titleLink.length ? titleLink : $(el).find("a").first();
      const href = linkEl.attr("href");
      const fullUrl = href?.startsWith("http") ? href : `https://www.flipkart.com${href || ""}`;

      // Image
      const imgEl = $(el).find("img").first();
      const image = imgEl.attr("src") || imgEl.attr("data-src") || "";

      // Rating: .CjyrHS span works for most categories
      const ratingText = $(el).find("span.CjyrHS").first().text().trim();
      const rating = parseFloat(ratingText) || null;

      // Review count
      const reviewText = $(el).find("span.PvbNMB").first().text().trim();
      const reviewCount = parseInt((reviewText.match(/[\d,]+/)?.[0] || "0").replace(/,/g, "")) || 0;

      // Discount
      const discountText = $(el).find(".HQe8jr span").first().text().trim();
      const discountMatch = discountText.match(/(\d+)%/);
      const priceChange = discountMatch ? -parseInt(discountMatch[1]) : 0;

      const dataId = $(el).attr("data-id") || "";

      results.push({
        name,
        url: fullUrl,
        store: "flipkart",
        brand: deriveBrand(name),
        category: deriveCategory(name),
        currentPrice,
        originalPrice: originalPrice || currentPrice,
        image,
        sku: dataId,
        rating,
        reviewCount,
        priceChange,
      });
    } catch {}
  });
  return results;
}

// ── Croma Scraper ──

const CROMA_CATEGORIES = [
  { search: "laptop", url: "https://www.croma.com/computers-tablets/laptops/c/10" },
  { search: "mobile phone", url: "https://www.croma.com/mobiles-tablets/mobiles/c/999" },
  { search: "tv", url: "https://www.croma.com/televisions-accessories/tvs/c/997" },
  { search: "headphone", url: "https://www.croma.com/headphones-speakers/headphones/c/30" },
  { search: "speaker", url: "https://www.croma.com/headphones-speakers/speakers/c/31" },
  { search: "earbud", url: "https://www.croma.com/headphones-speakers/earphones-earbuds/c/86" },
  { search: "tablet", url: "https://www.croma.com/computers-tablets/tablets/c/19" },
  { search: "smartwatch", url: "https://www.croma.com/headphones-speakers/smart-wearables/c/88" },
  { search: "camera", url: "https://www.croma.com/camera/c/21" },
  { search: "printer", url: "https://www.croma.com/computers-tablets/printers-scanners/c/18" },
  { search: "monitor", url: "https://www.croma.com/computers-tablets/monitors/c/17" },
  { search: "ac", url: "https://www.croma.com/home-appliances/air-conditioners/c/89" },
  { search: "refrigerator", url: "https://www.croma.com/home-appliances/refrigerators/c/90" },
  { search: "washing machine", url: "https://www.croma.com/home-appliances/washing-machines/c/91" },
  { search: "microwave", url: "https://www.croma.com/home-appliances/microwaves/c/69" },
];

function parseCromaJSON(raw) {
  raw = raw.replace(/:\s*undefined\s*(?=[,}\]])/g, ":null");
  raw = raw.replace(/:\s*false\s*(?=[,}\]])/g, ":false");
  raw = raw.replace(/:\s*true\s*(?=[,}\]])/g, ":true");
  raw = raw.replace(/,\s*\]/g, "]");
  raw = raw.replace(/,\s*\}/g, "}");
  raw = raw.replace(/\\u002F/g, "\\/");
  let depth = 0, endPos = -1, inString = false, escape = false;
  for (let i = 0; i < raw.length; i++) {
    if (escape) { escape = false; continue; }
    if (raw[i] === "\\" && inString) { escape = true; continue; }
    if (raw[i] === '"' && !escape) { inString = !inString; continue; }
    if (inString) continue;
    if (raw[i] === "{") depth++;
    else if (raw[i] === "}") { depth--; if (depth === 0) { endPos = i + 1; break; } }
  }
  if (endPos <= 0) return null;
  raw = raw.substring(0, endPos);
  try { return JSON.parse(raw); }
  catch { return null; }
}

async function scrapeCromaCategory(cat) {
  const results = [];
  let rawHtml = null;
  for (let i = 0; i <= 2; i++) {
    try {
      const res = await axios.get(cat.url, { headers: HEADERS, timeout: 20000 });
      rawHtml = res.data;
      break;
    } catch {
      if (i === 2) return results;
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
  if (!rawHtml) return results;
  const startIdx = rawHtml.indexOf("window.__INITIAL_DATA__");
  if (startIdx < 0) return results;

  const eqIdx = rawHtml.indexOf("=", startIdx);
  const valStart = rawHtml.indexOf("{", eqIdx);
  if (valStart < 0) return results;

  const data = parseCromaJSON(rawHtml.substring(valStart));
  if (!data) return results;

  const products = data.plpReducer?.plpData?.products || [];

  for (const p of products) {
    try {
      const name = p.name || "";
      if (!name || name.length < 5) continue;

      const currentPrice = p.mrp?.value || p.price || 0;
      if (!currentPrice) continue;

      const urlPath = p.url || "";
      const fullUrl = urlPath.startsWith("http") ? urlPath : urlPath ? `https://www.croma.com${urlPath}` : cat.url;

      let image = p.plpImage || "";
      if (image && !image.startsWith("http")) image = "https:" + image;

      const rating = p.averageRating || null;

      const priceChange = p.discount
        ? -Math.abs(p.discount)
        : p.discountValue
          ? -(parseInt(p.discountValue.match(/\d+/)?.[0] || "0") || 0)
          : 0;

      results.push({
        name,
        url: fullUrl,
        store: "croma",
        brand: deriveBrand(name),
        category: deriveCategory(name),
        currentPrice,
        originalPrice: currentPrice,
        image,
        rating,
        reviewCount: p.finalReviewRatingCount || 0,
        priceChange,
      });
    } catch {}
  }

  return results;
}

export async function scrapeCromaProduct(url, name, category) {
  const $ = await fetchAndParse(url);
  if (!$) return null;

  try {
    const title = $("h1").first().text().trim() || name;
    const priceEl = $(".pdpPrice, .final-price, .offer-price, .amount, [class*='price']").first();
    const priceText = priceEl.text().trim();
    const currentPrice = extractPrice(priceText);
    if (!currentPrice) return null;

    const imgEl = $("img").first();
    const image = imgEl.attr("src") || "";

    return {
      name: title,
      url,
      store: "croma",
      brand: deriveBrand(title),
      category: category || deriveCategory(title),
      currentPrice,
      originalPrice: currentPrice,
      image,
      rating: null,
      reviewCount: 0,
      priceChange: 0,
    };
  } catch {
    return null;
  }
}

// ── Main Scraper ──
const SEARCH_TERMS = {
  amazon: AMAZON_SEARCH_URLS,
  flipkart: FLIPKART_SEARCH_URLS,
  croma: CROMA_CATEGORIES,
};

async function scrapeStore(store) {
  const results = [];
  const errors = [];
  const terms = SEARCH_TERMS[store];

  for (const term of terms) {
    try {
      let items;
      if (store === "amazon") items = await scrapeAmazon(term);
      else if (store === "flipkart") items = await scrapeFlipkart(term);
      else if (store === "croma") items = await scrapeCromaCategory(term);
      else continue;

      for (const item of items) {
        if (!results.some((r) => r.url === item.url)) {
          results.push(item);
        }
      }

      await new Promise((r) => setTimeout(r, 2500));
    } catch (err) {
      errors.push({ store, query: term.search || term, message: err.message });
    }
  }

  return { results, errors };
}

export async function scrapeAllStores(storeFilter) {
  const allResults = [];
  const allErrors = [];
  const stores = storeFilter ? [storeFilter] : ["amazon", "flipkart", "croma"];

  for (const store of stores) {
    console.log(`[Scraper] Starting ${store}...`);
    const { results, errors } = await scrapeStore(store);
    allResults.push(...results);
    allErrors.push(...errors);
    console.log(`[Scraper] ${store}: ${results.length} items, ${errors.length} errors`);
  }

  console.log(`[Scraper] Total: ${allResults.length} items, ${allErrors.length} errors`);
  return { results: allResults, errors: allErrors };
}

// ── Database Update ──
export async function updateDatabase(results) {
  let created = 0;
  let updated = 0;

  for (const item of results) {
    try {
      const existing = await Product.findOne({ url: item.url });
      if (existing) {
        const oldPrice = existing.currentPrice;
        const newPrice = item.currentPrice;
        const priceChanged = oldPrice !== newPrice;

        if (priceChanged) {
          const changeAmount = newPrice - oldPrice;
          const changePercentage = oldPrice > 0 ? Math.round((changeAmount / oldPrice) * 10000) / 100 : 0;
          const changeType = changeAmount > 0 ? "increase" : changeAmount < 0 ? "decrease" : "unchanged";

          await PriceHistory.create({
            productId: existing._id,
            storeName: item.store,
            oldPrice,
            newPrice,
            changeAmount,
            changePercentage,
            changeType,
            sourceUrl: item.url,
          });
        }

        existing.currentPrice = newPrice;
        existing.originalPrice = item.originalPrice || existing.originalPrice;
        existing.priceChange = item.priceChange || existing.priceChange;
        existing.lastChecked = new Date();
        if (item.image && !existing.image) existing.image = item.image;
        if (item.rating) existing.rating = item.rating;
        if (item.reviewCount) existing.reviewCount = item.reviewCount;
        if (item.category) existing.category = item.category;
        if (item.brand && !existing.brand) existing.brand = item.brand;
        await existing.save();
        updated++;
      } else {
        await Product.create(item);
        created++;
      }
    } catch (err) {
      console.error(`[Scraper] DB error for ${item.name}: ${err.message}`);
    }
  }

  return { created, updated };
}
