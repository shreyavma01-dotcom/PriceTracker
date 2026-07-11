const AMAZON_USER_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:127.0) Gecko/20100101 Firefox/127.0",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
];

function amazonHeaders(extra) {
  return {
    "User-Agent": AMAZON_USER_AGENTS[Math.floor(Math.random() * AMAZON_USER_AGENTS.length)],
    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
    "Accept-Language": "en-IN,en;q=0.9",
    ...extra,
  };
}

function isChallenge(html, status) {
  if (status !== 200 || !html) return false;
  if (/<meta\s+http-equiv\s*=\s*["']?refresh["']?/i.test(html) && html.length < 5000) return true;
  const l = html.toLowerCase();
  if (l.includes("enter the characters you see below") && l.includes("captcha")) return true;
  if (l.includes("sorry, we just need to make sure you're not a robot")) return true;
  if (l.includes("verify you are human")) return true;
  if (l.includes("automated access") && html.length < 3000) return true;
  return false;
}

async function amazonFetch(url, options = {}, retries = 3) {
  const isDetailPage = url.includes("/dp/");
  let lastErr;
  for (let i = 0; i < retries; i++) {
    try {
      const hdrs = amazonHeaders(options.headers || {});
      if (isDetailPage) hdrs.Referer = "https://www.amazon.in/s?k=laptop";
      const ms = options.timeout || (isDetailPage ? 25000 : 20000);
      const resp = await fetch(url, { headers: hdrs, signal: AbortSignal.timeout(ms) });
      const text = await resp.text();
      if (isChallenge(text, resp.status)) {
        lastErr = new Error(`Challenge page (attempt ${i + 1}/${retries})`);
        if (i < retries - 1) await new Promise(r => setTimeout(r, 1500 * (i + 1)));
        continue;
      }
      return { html: text, resp, status: resp.status };
    } catch (e) {
      lastErr = e;
      if (i < retries - 1) await new Promise(r => setTimeout(r, 1500 * (i + 1)));
    }
  }
  throw lastErr || new Error(`Amazon fetch failed after ${retries} retries`);
}

export async function searchAmazon(keyword, maxResults = 10) {
  try {
    const url = `https://www.amazon.in/s?k=${encodeURIComponent(keyword)}`;
    const { html, resp } = await amazonFetch(url, { timeout: 20000 });
    const { load } = await import("cheerio");
    const $ = load(html);
    const results = [];

    $('[data-component-type="s-search-result"]').slice(0, maxResults).each((i, el) => {
      const link = $(el).find("a.a-link-normal.s-line-clamp-2").first() || $(el).find("h2 a").first();
      const name = link.text().trim() || "";
      let href = link.attr("href") || "";
      if (href && !href.startsWith("http")) href = "https://www.amazon.in" + href;
      const fullUrl = (() => {
        try {
          const u = new URL(href);
          const sp = u.searchParams.get("url");
          if (sp) return "https://www.amazon.in" + decodeURIComponent(sp);
        } catch {}
        return href;
      })();
      const img = $(el).find("img.s-image").first().attr("src") || "";
      const price = $(el).find(".a-price-whole").first().text().replace(/[^0-9.]/g, "") || "0";
      const rating = $(el).find(".a-icon-alt").first().text().match(/[\d.]+/)?.[0] || "";
      const reviews = $(el).find(".a-size-base.s-underline-text").first().text().replace(/[^0-9]/g, "") || "0";
      const asin = fullUrl.match(/\/dp\/([A-Z0-9]{10})/)?.[1] || "";
      if (name) {
        results.push({
          name, url: fullUrl, image: img, currentPrice: parseFloat(price) || 0,
          rating: parseFloat(rating) || 0, reviewCount: parseInt(reviews) || 0,
          asin, store: "amazon",
        });
      }
    });

    return { results, status: resp.status, challenge: false };
  } catch (err) {
    if (err.message?.includes("Challenge")) {
      return { results: [], status: 0, challenge: true, error: err.message };
    }
    return { results: [], status: 0, challenge: false, error: err.message };
  }
}

export async function extractAmazonDetail(url) {
  const { load } = await import("cheerio");
  const { renderedHTML } = await import("../browser.js");
  try {
    const cleanUrl = url.includes("sspa/click") ? new URL(url).searchParams.get("url") || url : url;
    const finalUrl = cleanUrl && cleanUrl.startsWith("/") ? "https://www.amazon.in" + cleanUrl : cleanUrl;
    const html = await renderedHTML(finalUrl, "#productTitle, #corePrice_desktop", 30000);
    const $ = load(html);

    const name = $("#productTitle").text().trim() || $(".product-title-word-break").text().trim() || "";
    if (!name) return null;

    const brand = $("#bylineInfo").text().replace(/^Visit the\s+|Store$/gi, "").trim() || "";
    const price = $(".a-price-whole").first().text().replace(/[^0-9.]/g, "");
    const priceFraction = $(".a-price-fraction").first().text();
    const currentPrice = price ? parseFloat(price + (priceFraction ? "." + priceFraction : "")) : 0;
    const origText = $(".a-text-price span.a-offscreen").first().text().replace(/[^0-9.]/g, "");
    const originalPrice = origText ? parseFloat(origText) : currentPrice;
    const discount = originalPrice > currentPrice ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100) : 0;
    const rating = parseFloat($(".a-icon-alt").first().text().match(/[\d.]+/)?.[0]) || 0;
    const reviewCount = parseInt($("#acrCustomerReviewText").first().text().replace(/[^0-9]/g, "")) || 0;
    const image = $("#landingImage").first().attr("src") || $("#imgTagWrapperId img").first().attr("src") || "";
    const images = [];
    $("#altImages img").each((i, el) => {
      const src = $(el).attr("src")?.replace(/\._.*?_\./g, ".");
      if (src) images.push(src);
    });

    const seller = $("#sellerProfileTriggerId").text().trim() || $("#merchantInfo").text().trim() || "";
    const inStock = !$("#outOfStock").length && !$(".a-button-unavailable").length;
    const asin = finalUrl.match(/\/dp\/([A-Z0-9]{10})/)?.[1] || "";
    const warranty = $("#product-warranty .a-size-small").text().trim() || "";

    let brandFromLD = "", mpnFromLD = "", skuFromLD = "", gtinFromLD = "";
    const specs = {};
    $('script[type="application/ld+json"]').each((i, el) => {
      try {
        const data = JSON.parse($(el).text());
        const items = Array.isArray(data) ? data : [data];
        for (const item of items) {
          if (item["@type"] === "Product") {
            if (item.brand?.name) brandFromLD = item.brand.name;
            if (item.mpn) mpnFromLD = item.mpn;
            if (item.sku) skuFromLD = item.sku;
            if (item.gtin13) gtinFromLD = item.gtin13;
          }
        }
      } catch {}
    });

    const specRows = $("#productOverview_feature_div tr, .a-spacing-small tr, #technicalSpecifications_section tr");
    specRows.each((i, el) => {
      const label = $(el).find("td:first, th:first").text().trim().toLowerCase().replace(/\s+/g, "");
      const value = $(el).find("td:last").text().trim();
      if (label && value) specs[label] = value;
    });

    const result = {
      store: "amazon", url: finalUrl, name, brand: brand || brandFromLD,
      currentPrice, originalPrice, discount, rating, reviewCount, image, images,
      asin, seller, inStock, warranty,
      processor: specs?.processor || specs?.processortype || "",
      gpu: specs?.gpu || specs?.graphicscoprocessor || specs?.graphicsdescription || "",
      ram: specs?.ram || specs?.ramsize || specs?.memorysize || "",
      storage: specs?.storage || specs?.harddrivesize || specs?.harddiskdescription || specs?.totalssdcapacity || "",
      ssd: specs?.totalssdcapacity || specs?.ssd || "",
      hdd: specs?.harddisksize || specs?.hdd || "",
      screenSize: specs?.screensize || specs?.displaysize || specs?.screensizedescription || "",
      resolution: specs?.resolution || specs?.displayresolution || specs?.resolutiondescription || "",
      refreshRate: specs?.refreshrate || "",
      touchScreen: (specs?.touchscreen || specs?.touchscreendescription || "").toLowerCase().includes("yes") || false,
      panelType: specs?.paneltype || specs?.displaytype || specs?.screentype || "",
      os: specs?.operatingsystem || specs?.os || "",
      battery: specs?.battery || specs?.batterydescription || specs?.powerbattery || "",
      batteryCapacity: specs?.batterycapacity || specs?.batterysize || specs?.watthours || "",
      batteryLife: specs?.batterylife || specs?.batteryruntime || specs?.batteryruntimeupto || "",
      camera: specs?.camera || specs?.frontcamera || specs?.rearcamera || specs?.cameradescription || "",
      ports: specs?.ports || specs?.connectivityports || specs?.interface || "",
      connectivity: specs?.connectivity || specs?.connectivitytechnology || "",
      bluetooth: specs?.bluetooth || specs?.bluetoothversion || "",
      wifi: specs?.wifi || specs?.wirelessnetwork || specs?.wirelessconnectivity || "",
      network: specs?.networksupport || specs?.networktechnology || specs?.cellular || "",
      weight: specs?.weight || specs?.itemweight || "",
      dimensions: specs?.dimensions || specs?.productdimensions || "",
      material: specs?.material || specs?.materialtype || "",
      color: specs?.color || specs?.color_description || "",
      features: [],
      manufacturer: specs?.manufacturer || specs?.brand || brand || "",
      series: specs?.series || specs?.modelname || specs?.productname || "",
      modelNumber: specs?.modelnumber || specs?.model_number || specs?.itemmodelnumber || "",
      mpn: mpnFromLD || specs?.mpn || "",
      sku: skuFromLD || specs?.sku || specs?.partnumber || "",
      delivery: specs?.delivery || specs?.shipping || "",
    };
    return result;
  } catch (err) {
    return null;
  }
}
