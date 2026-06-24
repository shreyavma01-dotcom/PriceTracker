import mongoose from 'mongoose';
import Product from '../models/Products.js';
import dotenv from 'dotenv';
dotenv.config();
await mongoose.connect(process.env.MONGO_URI);

// Find the HP Omen product
const p = await Product.findOne({ name: /HP Omen/i });
if (!p) { console.log('Product not found'); process.exit(0); }

console.log('Product:', p.name);
console.log('Store:', p.store);
console.log('URL:', p.url);
console.log('image field:', JSON.stringify(p.image));
console.log('images field:', JSON.stringify(p.images));
console.log('image type:', typeof p.image);

// Now fetch the page and look for the product image
const res = await fetch(p.url, {
  headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
});
const html = await res.text();

// Look for JSON-LD product image
const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
if (ldMatch) {
  try {
    const json = JSON.parse(ldMatch[1]);
    const graph = json['@graph'] || [json];
    for (const item of graph) {
      if (item['@type'] === 'Product') {
        console.log('JSON-LD image:', JSON.stringify(item.image));
        console.log('JSON-LD name:', item.name);
      }
    }
  } catch(e) {
    console.log('JSON-LD parse error:', e.message);
  }
}

// Look for og:image
const ogMatch = html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i);
if (ogMatch) console.log('og:image:', ogMatch[1]);

// Look for any large product image
const imgSrcs = [...html.matchAll(/<img[^>]+src="(https:[^"]+)"[^>]*>/gi)];
const prodImgs = imgSrcs.filter(m => m[1].includes('croma') && !m[1].includes('logo') && !m[1].includes('icon'));
console.log('Potential product images:');
prodImgs.slice(0,3).forEach(m => console.log('  ' + m[1]));

await mongoose.disconnect();
