const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36";

export async function searchFlipkart(keyword, maxResults = 10) {
  try {
    const cookieResp = await fetch("https://www.flipkart.com", {
      headers: { "User-Agent": UA, "Accept-Language": "en-IN,en;q=0.9" },
    });
    const cookies = (cookieResp.headers.getSetCookie?.() || []).join("; ");
    const resp = await fetch(`https://www.flipkart.com/search?q=${encodeURIComponent(keyword)}`, {
      headers: {
        "User-Agent": UA,
        "Accept-Language": "en-IN,en;q=0.9",
        Cookie: cookies,
        Referer: "https://www.flipkart.com/",
      },
      signal: AbortSignal.timeout(15000),
    });
    const html = await resp.text();
    const { load } = await import("cheerio");
    const $ = load(html);
    const results = [];

    $("div[data-id]").slice(0, maxResults).each((i, el) => {
      const link = $(el).find("a.k7wcnx").first();
      const name = $(el).find(".RG5Slk").first().text().trim() || link.attr("title")?.trim() || "";
      let href = link.attr("href") || "";
      if (href && !href.startsWith("http")) href = "https://www.flipkart.com" + (href.startsWith("/") ? href : "/" + href);
      const img = $(el).find("img.UCc1lI").first().attr("src") || $(el).find("img").first().attr("src") || "";
      const price = $(el).find(".hZ3P6w.DeU9vF").first().text().replace(/[^0-9]/g, "");
      const rating = $(el).find(".CjyrHS").first().text().match(/[\d.]+/)?.[0] || "";
      const reviews = $(el).find(".PvbNMB").first().text().replace(/[^0-9]/g, "") || "0";
      if (name && href) {
        results.push({
          name, url: href, image: img, currentPrice: parseFloat(price) || 0,
          rating: parseFloat(rating) || 0, reviewCount: parseInt(reviews) || 0,
          store: "flipkart",
        });
      }
    });

    return { results, status: resp.status };
  } catch (err) {
    return { results: [], status: 0, error: err.message };
  }
}

export async function extractFlipkartDetail(url) {
  const { load } = await import("cheerio");
  const { renderedHTML } = await import("../browser.js");
  try {
    const html = await renderedHTML(url, "._30jeq3._16Jk6d, .Nx9bqj", 25000);
    const $ = load(html);

    let name = "", brand = "", currentPrice = 0, originalPrice = 0, image = "", images = [];
    let inStock = true, rating = 0, reviewCount = 0, seller = "", sku = "", mpn = "", gtin = "";

    $('script[type="application/ld+json"]').each((i, el) => {
      try {
        const data = JSON.parse($(el).text());
        const items = Array.isArray(data) ? data : [data];
        for (const item of items) {
          if (item["@type"] === "Product") {
            if (item.name) name = item.name;
            if (item.brand?.name) brand = item.brand.name;
            if (item.offers?.price && !currentPrice) currentPrice = parseFloat(item.offers.price) || 0;
            if (item.offers?.availability) inStock = item.offers.availability.includes("InStock") || item.offers.availability.includes("instock");
            if (item.sku) sku = item.sku;
            if (item.mpn) mpn = item.mpn;
            if (item.gtin13) gtin = item.gtin13;
            if (item.gtin12) gtin = item.gtin12 || gtin;
            if (item.image) {
              const imgs = Array.isArray(item.image) ? item.image : [item.image];
              image = imgs[0] || image;
              images = imgs;
            }
          }
        }
      } catch {}
    });

    if (!name) name = $("h1").first().text().trim() || "";
    if (!name) return null;
    if (!brand) brand = $('[class*="brand"]').first().text().replace("Brand:", "").trim() || "";
    if (!currentPrice) {
      const sellPriceEl = $("._30jeq3._16Jk6d, .Nx9bqj, .hl05eU, ._1_WHN1")
        .filter((i, el) => $(el).text().trim().match(/^₹[\d,]+$/)).first();
      const sellText = sellPriceEl.text().replace(/[^0-9]/g, "");
      if (sellText) currentPrice = parseFloat(sellText) || 0;
    }
    if (!originalPrice) {
      const origEl = $("._3I9_wc, ._1zpo6E, ._3A8xYb, ._2aB0Fl")
        .filter((i, el) => $(el).text().trim().match(/^₹[\d,]+$/)).first();
      const origText = origEl.text().replace(/[^0-9]/g, "");
      if (origText && parseFloat(origText) > currentPrice) originalPrice = parseFloat(origText);
    }

    const imEl = $("._3kidJX, ._2rQPCK, ._1Bwe1G img, .CXW8mj img").first();
    if (!image) image = imEl.attr("src") || imEl.attr("data-src") || "";
    $("._3kidJX, ._2rQPCK, .CXW8mj img").each((i, el) => {
      const src = $(el).attr("src") || $(el).attr("data-src") || "";
      if (src && images.indexOf(src) < 0) images.push(src);
    });
    if (!image && images.length) image = images[0];

    const ratingEl = $("._1wB99o ._3LWZlK, ._2dQ7Hk ._3LWZlK").first().text();
    if (!rating) rating = parseFloat(ratingEl) || 0;
    const revEl = $("._1wB99o ._2_R_DZ, ._2dQ7Hk ._2_R_DZ").first().text().replace(/[^0-9]/g, "");
    if (!reviewCount) reviewCount = parseInt(revEl) || 0;

    if (!currentPrice) return null;

    const specs = {};
    $("._1UhVsV, ._3nY6x8 tr, ._3_3Jvs tr, ._1i0vAw tr").each((i, el) => {
      const label = $(el).find("td:first, th:first").text().trim().toLowerCase().replace(/\s+/g, "");
      const value = $(el).find("td:last").text().trim();
      if (label && value) specs[label] = value;
    });

    const discount = originalPrice > currentPrice ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100) : 0;

    return {
      store: "flipkart", url, name, brand, currentPrice, originalPrice, discount,
      rating, reviewCount, image, images, sku, mpn, inStock, seller,
      processor: specs?.processor || specs?.processortype || "",
      gpu: specs?.gpu || specs?.graphicscard || specs?.graphicsdescription || "",
      ram: specs?.ram || specs?.ramsize || specs?.memorysize || "",
      storage: specs?.storage || specs?.harddrivesize || specs?.harddiskdescription || specs?.totalssdcapacity || "",
      ssd: specs?.totalssdcapacity || specs?.ssd || "",
      hdd: specs?.harddisksize || specs?.hdd || "",
      screenSize: specs?.screensize || specs?.displaysize || specs?.screensizedescription || "",
      resolution: specs?.resolution || specs?.displayresolution || "",
      refreshRate: specs?.refreshrate || "",
      touchScreen: (specs?.touchscreen || specs?.touchscreendescription || "").toLowerCase().includes("yes") || false,
      panelType: specs?.paneltype || specs?.displaytype || specs?.screentype || "",
      os: specs?.operatingsystem || specs?.os || "",
      battery: specs?.battery || specs?.batterydescription || specs?.powerbattery || "",
      batteryCapacity: specs?.batterycapacity || specs?.batterysize || specs?.watthours || "",
      batteryLife: specs?.batterylife || specs?.batteryruntime || specs?.batteryruntimeupto || "",
      camera: specs?.camera || specs?.frontcamera || specs?.rearcamera || specs?.cameradescription || "",
      ports: specs?.ports || specs?.connectivitytechnology || specs?.interface || "",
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
      delivery: specs?.delivery || specs?.shipping || "",
    };
  } catch (err) {
    return null;
  }
}
