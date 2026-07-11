import mongoose from "mongoose";
import CanonicalProduct from "../models/CanonicalProduct.js";
import PriceHistory from "../models/PriceHistory.js";
import StagingProduct from "../lib/scrapers/pipeline/StagingProduct.js";

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/price_tracker";

async function main() {
  await mongoose.connect(MONGODB_URI);
  console.log("Connected to MongoDB\n");

  console.log("This will DELETE all existing data and start fresh with the new pipeline.");
  console.log("Are you sure? (yes/no)");
  process.stdin.once("data", async (input) => {
    const answer = input.toString().trim().toLowerCase();
    if (answer !== "yes") {
      console.log("Aborted.");
      process.exit(0);
    }

    const oldCanonicals = await CanonicalProduct.countDocuments();
    const oldPriceHistory = await PriceHistory.countDocuments();
    const oldStaging = await StagingProduct.countDocuments();

    await CanonicalProduct.deleteMany({});
    console.log(`Deleted ${oldCanonicals} CanonicalProduct documents`);

    await PriceHistory.deleteMany({});
    console.log(`Deleted ${oldPriceHistory} PriceHistory documents`);

    await StagingProduct.deleteMany({});
    console.log(`Deleted ${oldStaging} StagingProduct documents`);

    console.log("\nDone. Database is clean. Run the scraper to generate new data.");
    process.exit(0);
  });
}

main().catch(err => { console.error(err); process.exit(1); });
