import mongoose from "mongoose";
import Product from "../models/Products.js";

async function migrate() {
  await mongoose.connect("mongodb://127.0.0.1:27017/price_tracker");
  console.log("Connected");

  const result = await Product.updateMany(
    { isActive: { $exists: false } },
    { $set: { isActive: true } }
  );
  console.log("Updated " + result.modifiedCount + " products (matched " + result.matchedCount + ")");

  const active = await Product.countDocuments({ isActive: true });
  console.log("Active products: " + active);

  process.exit(0);
}

migrate().catch((err) => { console.error(err); process.exit(1); });
