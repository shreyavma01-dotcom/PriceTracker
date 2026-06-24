import { deriveBrand } from "./services/scraper.js";

const tests = [
  "Samsung Galaxy M07 Mobile (Black, 4GB RAM, 64GB Storage)",
  "boAt Rockerz 480, RGB LEDs, 40mm Drivers",
  "Apple 2026 MacBook Pro Laptop with M5 Max chip",
  "HP Victus, AMD Ryzen 7 7445HS, 4GB RTX 2050",
  "Dell 15 (Previously Inspiron) Laptop",
  "realme NARZO 80 Lite 4G (Beach Gold 2026, 4GB+64GB)",
  "SONY BRAVIA 3 Series 164 cm (65 inches) 4K Ultra HD AI Smart LED Google TV",
  "Philips 80 cm (32 inches) 6100 Series Frameless HD Smart LED Google TV",
  "BELLAVITA CEO MAN and WHITE OUD Unisex | Long Lasting Perfume",
  "Noise Two Wireless On Ear Headphones with 50 Hours Playtime",
  "Wild Stone Edge Edp Premium Perfume For Men,100 Ml",
  "Xiaomi 80 cm (32 inch) F Series HD Ready Smart LED Fire TV",
  "Lenovo V15 G4 AMD Athlon Silver 7120U Laptop",
  "ASUS Vivobook 15, Smartchoice, Intel Core i5 13th Gen",
  "Zebronics Thunder (2026 Upgrade) Wireless Headphones, BTv6.0",
  "Google Pixel 10a 5G (8GB RAM, 256GB, Obsidian)",
  "MOTOROLA 218 cm (85 inch) Ultra HD (4K) Mini LED Smart Google TV 2026",
  "Croma 127cm (50 inch) 4K Ultra HD LED Smart Google TV",
  "boAt Storm Call 4 India's first Smartwatch with Type-C Charging",
  "boAt Storm Call w/ 4.29 cm(1.69\"), BT Calling",
  "Boat Storm Call 3 w/TBT Navigation, Daily Activity Tracker",
  "TCL C6K 140 cm (55 inch) QD-Mini LED 4K Ultra HD Smart Google TV",
];

console.log("Brand detection (start-of-name only):");
for (const t of tests) {
  const brand = deriveBrand(t);
  console.log(`  "${brand.padEnd(15)}" <- ${t.substring(0, 60)}`);
}
