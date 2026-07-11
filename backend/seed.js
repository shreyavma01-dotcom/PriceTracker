import User from "./models/User.js";

export async function seedUsers() {
  const count = await User.countDocuments();
  if (count === 0) {
    await User.create({ name: "Admin", email: "admin@pricewatch.com", password: "admin123", role: "admin" });
    console.log("[Seed] Default admin user created (admin@pricewatch.com / admin123)");
  }
}
