import mongoose from 'mongoose';
import Product from '../models/Products.js';
import dotenv from 'dotenv';
dotenv.config();
await mongoose.connect(process.env.MONGO_URI);

// Find all products whose first 4 words match "philips air fryer"
function productKey(name) {
  return name.split(' ').slice(0, 4).join(' ').toLowerCase().replace(/[^a-z0-9 ]/g, '');
}

const all = await Product.find({}).lean();
const target = productKey('Philips Air Fryer');
console.log('Target key:', target);

const matches = all.filter(p => productKey(p.name) === target);
console.log(`\nProducts matching "${target}": ${matches.length}`);
matches.forEach(p => {
  console.log(`  ${p.store} ₹${p.currentPrice}: ${p.name.slice(0, 70)}`);
});

// Also show the closest other Philips keys
const philipsKeys = [...new Set(all.filter(p => p.name.toLowerCase().startsWith('philips')).map(p => productKey(p.name)))];
console.log('\nAll Philips product keys:');
philipsKeys.sort().forEach(k => {
  const count = all.filter(p => productKey(p.name) === k).length;
  const sample = all.find(p => productKey(p.name) === k);
  console.log(`  "${k}" (${count}) - ${sample.name.slice(0, 50)}`);
});

await mongoose.disconnect();
