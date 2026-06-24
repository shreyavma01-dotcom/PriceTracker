import * as cheerio from "cheerio";
import mongoose from 'mongoose';
import Product from '../models/Products.js';
import dotenv from 'dotenv';
dotenv.config();

const HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "Accept-Language": "en-IN,en;q=0.9,hi;q=0.8",
};

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

function validatePrice(category, price) {
  const MIN_PRICE = { Electronics: 100, Fashion: 100, Home: 100, Books: 50, Sports: 100, Beauty: 50, Toys: 50, Grocery: 10, Automotive: 100, Office: 50, Health: 50 };
  const MAX_PRICE = { Electronics: 500000, Fashion: 100000, Home: 200000, Books: 10000, Sports: 100000, Beauty: 50000, Toys: 50000, Grocery: 10000, Automotive: 200000, Office: 100000, Health: 50000 };
  if (!price || isNaN(price)) return false;
  const min = MIN_PRICE[category] || 50;
  const max = MAX_PRICE[category] || 500000;
  return price >= min && price <= max;
}

async function parseFlipkartSearch(keyword, category) {
  const url = `https://www.flipkart.com/search?q=${encodeURIComponent(keyword)}`;
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(12000) });
  const html = await res.text();
  const $ = cheerio.load(html);
  const seen = new Set();
  const products = [];

  $("a").each((i, el) => {
    const href = $(el).attr("href");
    if (!href || !href.includes("/p/")) return;
    const fullUrl = "https://www.flipkart.com" + href.split("?")[0];
    if (seen.has(fullUrl)) return;
    seen.add(fullUrl);
    const name = $(el).find("img").first().attr("alt") || "";
    const priceText = $(el).text().match(/₹([\d,]+)/);
    const price = priceText ? parseFloat(priceText[1].replace(/,/g, "")) : null;
    const img = $(el).find("img").first().attr("src") || "";
    const sku = href.match(/\/p\/([^/?]+)/)?.[1] || "";
    const brand = name.split(" ")[0] || "";
    if (name && price && validatePrice(category, price) && name.length > 3) {
      products.push({ name, url: fullUrl, store: "flipkart", category, image: img, currentPrice: price, sku, brand, asin: sku });
    }
  });
  return products;
}

async function parseAmazonSearch(keyword, category) {
  const url = `https://www.amazon.in/s?k=${encodeURIComponent(keyword)}`;
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(12000) });
  const html = await res.text();
  const $ = cheerio.load(html);
  const products = [];

  $("div[data-component-type='s-search-result']").each((i, card) => {
    const $card = $(card);
    const asin = $card.attr("data-asin");
    if (!asin || !asin.match(/^B0/)) return;
    const url = "https://www.amazon.in/dp/" + asin;
    const name = $card.find("h2").first().text().trim() || $card.find("img").first().attr("alt") || "";
    const img = $card.find("img").first().attr("src") || $card.find("img").first().attr("data-src") || "";
    let price = null;
    const priceEl = $card.find("span.a-offscreen").first();
    if (priceEl.length) {
      const m = priceEl.text().match(/₹?([\d,]+)/);
      if (m) price = parseFloat(m[1].replace(/,/g, ""));
    }
    if (!price) {
      const m = $card.text().match(/₹([\d,]+)/);
      if (m) price = parseFloat(m[1].replace(/,/g, ""));
    }
    const ratingEl = $card.find("span.a-icon-alt").first().text();
    const rating = ratingEl ? parseFloat(ratingEl.match(/[\d.]+/)?.[0]) : null;
    const reviewEl = $card.find("span.a-size-base.s-underline-text").first().text();
    const reviewCount = reviewEl ? parseInt(reviewEl.replace(/,/g, "")) || 0 : 0;
    const brand = name.split(" ")[0] || "";
    if (name && price && validatePrice(category, price) && name.length > 3) {
      products.push({ name: name.trim(), url, store: "amazon", category, image: img, currentPrice: price, asin, sku: asin, brand, rating, reviewCount, inStock: true });
    }
  });
  return products;
}

// Test a few queries from each store
const queries = [
  { store: 'amazon', keyword: 'mobile phone', category: 'Electronics' },
  { store: 'amazon', keyword: 'hair dryer', category: 'Beauty' },
  { store: 'amazon', keyword: 'laptop', category: 'Electronics' },
  { store: 'flipkart', keyword: 'mobile phone', category: 'Electronics' },
  { store: 'flipkart', keyword: 'hair dryer', category: 'Beauty' },
  { store: 'flipkart', keyword: 'laptop', category: 'Electronics' },
];

for (const q of queries) {
  console.log(`\n${q.store} "${q.keyword}":`);
  if (q.store === 'amazon') {
    const r = await parseAmazonSearch(q.keyword, q.category);
    console.log(`  ${r.length} products`);
    r.slice(0, 2).forEach(p => console.log(`  ₹${p.currentPrice} asin=${p.asin}: ${p.name.slice(0, 50)}`));
  } else {
    const r = await parseFlipkartSearch(q.keyword, q.category);
    console.log(`  ${r.length} products`);
    r.slice(0, 2).forEach(p => console.log(`  ₹${p.currentPrice} sku=${p.sku}: ${p.name.slice(0, 50)}`));
  }
  await delay(1500 + Math.random() * 1000);
}
