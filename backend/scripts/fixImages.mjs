import mongoose from 'mongoose';
import Product from '../models/Products.js';
import dotenv from 'dotenv';
import { scrapeCromaProduct } from '../services/scraper.js';

dotenv.config();
await mongoose.connect(process.env.MONGO_URI);

const cromaProducts = await Product.find({ store: 'croma', $or: [{ image: '' }, { image: null }, { images: { $size: 0 } }] });
console.log(`Found ${cromaProducts.length} Croma products missing images`);

let fixed = 0;
for (const p of cromaProducts) {
  const result = await scrapeCromaProduct(p.url, p.name, p.category);
  if (result && result.image) {
    await Product.findByIdAndUpdate(p._id, { image: result.image, images: result.images || [result.image] });
    console.log(`  Fixed: ${p.name.slice(0, 40)} -> ${result.image.slice(0, 60)}`);
    fixed++;
  } else {
    console.log(`  Failed: ${p.name.slice(0, 40)}`);
  }
  await new Promise(r => setTimeout(r, 1500 + Math.random() * 1000));
}

console.log(`\nFixed ${fixed}/${cromaProducts.length} products`);
await mongoose.disconnect();
