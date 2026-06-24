import { Router } from "express";
import Product from "../models/Products.js";

const router = Router();

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
  Accept:
    "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "Accept-Language": "en-IN,en;q=0.9,hi;q=0.8",
};

async function fetchOGImage(url) {
  try {
    const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(10000) });
    const html = await res.text();
    const match = html.match(
      /<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i
    );
    if (match) return match[1];
    const altMatch = html.match(
      /<meta[^>]+content="([^"]+)"[^>]+property="og:image"/i
    );
    if (altMatch) return altMatch[1];
    const ldMatch = html.match(/"image"\s*:\s*"([^"]+)"/);
    return ldMatch ? ldMatch[1] : null;
  } catch {
    return null;
  }
}

async function searchAmazonImage(query) {
  try {
    const url = `https://www.amazon.in/s?k=${encodeURIComponent(query)}`;
    const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(10000) });
    const html = await res.text();
    const imgMatch = html.match(
      /<img[^>]+data-image-source="[^"]*"[^>]+src="([^"]+)"[^>]*>/
    );
    if (imgMatch) return imgMatch[1];
    const srcMatch = html.match(
      /<img[^>]+alt="[^"]*"[^>]+src="(https:\/\/[^"]+\._(AC_|SL_|UL_)[^"]+)"/
    );
    if (srcMatch) return srcMatch[1];
    const fallbackMatch = html.match(
      /src="(https:\/\/[^"]+\._(AC_|SL_)[^"]+)"/
    );
    return fallbackMatch ? fallbackMatch[1] : null;
  } catch {
    return null;
  }
}

router.post("/refresh", async (req, res) => {
  try {
    const missing = await Product.find({
      $or: [{ image: "" }, { image: null }, { image: { $exists: false } }],
    }).limit(50);

    let fixed = 0;
    let failed = 0;
    const results = [];

    for (const product of missing) {
      let img = null;

      // Try 1: fetch og:image from store URL
      if (product.url) {
        img = await fetchOGImage(product.url);
        if (img) {
          product.image = img;
          await product.save();
          fixed++;
          results.push({ id: product._id, name: product.name, source: "og:image", image: img });
          continue;
        }
      }

      // Try 2: search Amazon for product name
      img = await searchAmazonImage(product.name);
      if (img) {
        product.image = img;
        await product.save();
        fixed++;
        results.push({ id: product._id, name: product.name, source: "amazon", image: img });
      } else {
        failed++;
        results.push({ id: product._id, name: product.name, source: "none" });
      }
    }

    res.json({ fixed, failed, total: missing.length, results });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/refresh/:id", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: "Product not found" });

    let img = null;
    let source = null;

    if (product.url) {
      img = await fetchOGImage(product.url);
      source = "og:image";
    }

    if (!img) {
      img = await searchAmazonImage(product.name);
      source = "amazon";
    }

    if (img) {
      product.image = img;
      await product.save();
      res.json({ fixed: true, source, image: img });
    } else {
      res.json({ fixed: false, source: "none" });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
