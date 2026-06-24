import mongoose from 'mongoose';
import Product from '../models/Products.js';
import dotenv from 'dotenv';
dotenv.config();
await mongoose.connect(process.env.MONGO_URI);

function productKey(name) {
  return name.split(' ').slice(0, 4).join(' ').toLowerCase().replace(/[^a-z0-9 ]/g, '');
}

const all = await Product.find({}).lean();
const groups = new Map();
for (const p of all) {
  const key = productKey(p.name);
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(p);
}

// Find groups with mixed stores that have different products
let issues = [];
for (const [key, items] of groups) {
  if (items.length > 1) {
    const stores = [...new Set(items.map(i => i.store))];
    if (stores.length > 1) {
      // Check if all products are actually the same (by checking if names are very similar)
      const nameStarts = items.map(i => i.name.split(' ').slice(0, 5).join(' ').toLowerCase());
      const unique = new Set(nameStarts);
      if (unique.size > 1) {
        issues.push({ key, count: items.length, stores: stores.join(','), names: items.map(i => ({ store: i.store, name: i.name.slice(0, 50), price: i.currentPrice })) });
      }
    }
  }
}

issues.sort((a, b) => b.count - a.count);
console.log('Groups with mixed stores and different products:');
issues.slice(0, 20).forEach(g => {
  console.log(`\nKey: "${g.key}" (${g.count} items, ${g.stores})`);
  g.names.forEach(n => console.log(`  ${n.store} ₹${n.price}: ${n.name}`));
});

console.log(`\nTotal problematic groups: ${issues.length}`);
await mongoose.disconnect();
