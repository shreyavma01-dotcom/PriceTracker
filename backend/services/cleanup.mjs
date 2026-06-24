import mongoose from "mongoose";

await mongoose.connect("mongodb://127.0.0.1:27017/price_tracker");
const db = mongoose.connection.db;

const products = await db.collection("products").find().toArray();
const seen = new Set();
let removed = 0;

products.forEach(async (p) => {
  const url = p.url;
  if (seen.has(url)) {
    await db.collection("products").deleteOne({ _id: p._id });
    await db.collection("pricehistories").deleteMany({ productId: p._id });
    removed++;
  }
  seen.add(url);
});


console.log(`Kept ${seen.size} unique products, removed ${removed} duplicates`);
process.exit(0);
