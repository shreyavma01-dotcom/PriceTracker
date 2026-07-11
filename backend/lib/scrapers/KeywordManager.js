const CATEGORY_KEYWORDS = {
  laptops: [
    "Lenovo IdeaPad", "ASUS TUF", "HP Omen", "Dell G15", "Acer Nitro",
    "MacBook Air", "MacBook Pro", "Gaming Laptop", "Business Laptop",
  ],
  mobile: [
    "iPhone", "Samsung Galaxy", "Redmi Note", "OnePlus", "Vivo",
    "Motorola Edge", "Oppo Reno", "Google Pixel",
  ],
  tv: [
    "Sony Bravia", "Samsung Crystal UHD", "LG OLED", "TCL QLED",
    "Xiaomi Smart TV", "Hisense TV", "Panasonic TV",
  ],
  washingMachine: [
    "LG Front Load Washing Machine", "Samsung Top Load Washing Machine",
    "IFB Fully Automatic Washing Machine", "Bosch Washing Machine",
    "Whirlpool Washing Machine", "Panasonic Washing Machine",
  ],
  refrigerator: [
    "Samsung Refrigerator", "LG Refrigerator", "Whirlpool Refrigerator",
    "Godrej Refrigerator", "Haier Refrigerator", "Panasonic Refrigerator",
  ],
  airConditioner: [
    "Samsung Split AC", "LG Air Conditioner", "Voltas AC", "Blue Star AC",
    "Daikin AC", "Panasonic AC", "Hitachi AC", "Carrier AC", "Lloyd AC",
  ],
  microwave: [
    "LG Microwave", "Samsung Microwave", "IFB Microwave",
    "Panasonic Microwave", "Sharp Microwave", "Whirlpool Microwave",
  ],
  monitor: [
    "Dell Monitor", "LG Monitor", "Samsung Monitor", "HP Monitor",
    "Lenovo Monitor", "Acer Monitor", "BenQ Monitor",
  ],
  printer: [
    "HP Printer", "Canon Printer", "Epson Printer",
    "Brother Printer", "Pantum Printer",
  ],
  speaker: [
    "JBL Speaker", "Sony Speaker", "Bose Speaker", "Marshall Speaker",
    "Boat Speaker", "Philips Speaker",
  ],
  soundbar: [
    "Sony Soundbar", "JBL Soundbar", "Samsung Soundbar",
    "LG Soundbar", "Bose Soundbar", "Sennheiser Soundbar",
  ],
  earbuds: [
    "Apple AirPods", "Samsung Galaxy Buds", "Sony Earbuds",
    "Boat Earbuds", "OnePlus Buds", "Realme Buds", "Noise Earbuds",
  ],
  headphones: [
    "Sony Headphones", "Bose Headphones", "JBL Headphones",
    "Sennheiser Headphones", "Audio Technica Headphones",
  ],
  smartWatch: [
    "Apple Watch", "Samsung Galaxy Watch", "Noise Smart Watch",
    "Fire Boltt Watch", "Boat Watch", "Amazfit Watch",
  ],
  camera: [
    "Canon Camera", "Sony Camera", "Nikon Camera",
    "Panasonic Camera", "Fujifilm Camera", "GoPro",
  ],
  tablet: [
    "iPad", "Apple iPad", "Samsung Galaxy Tab", "Lenovo Tab",
    "Xiaomi Pad", "OnePlus Pad", "Realme Pad",
  ],
  airCooler: [
    "Symphony Air Cooler", "Bajaj Air Cooler", "Havells Air Cooler",
    "Orient Air Cooler", "Usha Air Cooler",
  ],
  waterPurifier: [
    "Kent Water Purifier", "Aquaguard Water Purifier", "AO Smith Water Purifier",
    "Livpure Water Purifier", "Eureka Forbes Water Purifier",
  ],
  vacuumCleaner: [
    "Dyson Vacuum Cleaner", "Philips Vacuum Cleaner", "Bajaj Vacuum Cleaner",
    "Eureka Forbes Vacuum Cleaner", "Karcher Vacuum Cleaner",
  ],
  dishwasher: [
    "Bosch Dishwasher", "LG Dishwasher", "Samsung Dishwasher",
    "IFB Dishwasher", "Whirlpool Dishwasher", "Haier Dishwasher",
  ],
  router: [
    "TP-Link Router", "D-Link Router", "Asus Router", "Netgear Router",
    "Xiaomi Router", "Tenda Router",
  ],
  powerBank: [
    "MI Power Bank", "Samsung Power Bank", "Realme Power Bank",
    "OnePlus Power Bank", "Boat Power Bank", "Anker Power Bank",
  ],
  keyboard: [
    "Logitech Keyboard", "Razer Keyboard", "Corsair Keyboard",
    "Redragon Keyboard", "TVS Keyboard", "Zebronics Keyboard",
  ],
  mouse: [
    "Logitech Mouse", "Razer Mouse", "HP Mouse", "Dell Mouse",
    "Zebronics Mouse", "Lenovo Mouse",
  ],
};

const CATEGORY_LABELS = {
  laptops: "Laptops",
  mobile: "Mobiles",
  tv: "TVs",
  washingMachine: "Washing Machine",
  refrigerator: "Refrigerator",
  airConditioner: "Air Conditioner",
  microwave: "Microwave",
  monitor: "Monitor",
  printer: "Printer",
  speaker: "Speaker",
  soundbar: "Soundbar",
  earbuds: "Earbuds",
  headphones: "Headphones",
  smartWatch: "Smart Watch",
  camera: "Camera",
  tablet: "Tablet",
  airCooler: "Air Cooler",
  waterPurifier: "Water Purifier",
  vacuumCleaner: "Vacuum Cleaner",
  dishwasher: "Dishwasher",
  router: "Router",
  powerBank: "Power Bank",
  keyboard: "Keyboard",
  mouse: "Mouse",
};

const CATEGORY_PRODUCT_TYPES = {
  laptops: "Laptop",
  mobile: "Mobile",
  tv: "TV",
  washingMachine: "Washing Machine",
  refrigerator: "Refrigerator",
  airConditioner: "Air Conditioner",
  microwave: "Microwave",
  monitor: "Monitor",
  printer: "Printer",
  speaker: "Speaker",
  soundbar: "Soundbar",
  earbuds: "Earbuds",
  headphones: "Headphones",
  smartWatch: "Smart Watch",
  camera: "Camera",
  tablet: "Tablet",
  airCooler: "Air Cooler",
  waterPurifier: "Water Purifier",
  vacuumCleaner: "Vacuum Cleaner",
  dishwasher: "Dishwasher",
  router: "Router",
  powerBank: "Power Bank",
  keyboard: "Keyboard",
  mouse: "Mouse",
};

const PRODUCT_SUBTYPES = {
  airConditioner: [
    { pattern: /split\s*ac/i, type: "Split AC" },
    { pattern: /window\s*ac/i, type: "Window AC" },
    { pattern: /tower\s*ac/i, type: "Tower AC" },
    { pattern: /portable\s*ac/i, type: "Portable AC" },
    { pattern: /\binverter\b/i, type: "Inverter AC" },
  ],
  microwave: [
    { pattern: /convection/i, type: "Convection Microwave" },
    { pattern: /solo/i, type: "Solo Microwave" },
    { pattern: /grill/i, type: "Grill Microwave" },
  ],
  washingMachine: [
    { pattern: /front\s*load/i, type: "Front Load" },
    { pattern: /top\s*load/i, type: "Top Load" },
    { pattern: /semi\s*automatic/i, type: "Semi Automatic" },
    { pattern: /fully\s*automatic/i, type: "Fully Automatic" },
  ],
  refrigerator: [
    { pattern: /single\s*door/i, type: "Single Door" },
    { pattern: /double\s*door/i, type: "Double Door" },
    { pattern: /side\s*by\s*side/i, type: "Side by Side" },
    { pattern: /french\s*d[i]?oor/i, type: "French Door" },
    { pattern: /multi\s*d[i]?oor/i, type: "Multi Door" },
  ],
  tv: [
    { pattern: /oled/i, type: "OLED TV" },
    { pattern: /qled/i, type: "QLED TV" },
    { pattern: /led/i, type: "LED TV" },
    { pattern: /smart\s*tv/i, type: "Smart TV" },
  ],
  laptops: [
    { pattern: /gaming/i, type: "Gaming Laptop" },
    { pattern: /business/i, type: "Business Laptop" },
    { pattern: /ultrabook|thin\s*and\s*light/i, type: "Ultrabook" },
    { pattern: /notebook/i, type: "Notebook" },
  ],
  mobile: [
    { pattern: /5g/i, type: "5G Smartphone" },
    { pattern: /\bsmartphone\b/i, type: "Smartphone" },
    { pattern: /\bfeature\s*phone\b/i, type: "Feature Phone" },
  ],
  monitor: [
    { pattern: /gaming/i, type: "Gaming Monitor" },
    { pattern: /curved/i, type: "Curved Monitor" },
    { pattern: /ultrawide/i, type: "Ultrawide Monitor" },
  ],
  printer: [
    { pattern: /laser/i, type: "Laser Printer" },
    { pattern: /ink[\s-]?jet|\bink\b/i, type: "Inkjet Printer" },
    { pattern: /all[\s-]?in[\s-]?one|multifunction/i, type: "All-in-One Printer" },
  ],
  speaker: [
    { pattern: /bluetooth|wireless/i, type: "Wireless Speaker" },
    { pattern: /smart\s*speaker|alexa|google\s*assistant/i, type: "Smart Speaker" },
    { pattern: /home\s*theater|home\s*theatre|5\.1|7\.1/i, type: "Home Theater" },
  ],
  soundbar: [
    { pattern: /dolby\s*atmos/i, type: "Dolby Soundbar" },
    { pattern: /soundbar|sound\s*bar/i, type: "Soundbar" },
  ],
  earbuds: [
    { pattern: /true\s*wireless|tws/i, type: "True Wireless" },
    { pattern: /wireless|bluetooth/i, type: "Wireless Earbuds" },
    { pattern: /neckband/i, type: "Neckband" },
  ],
  headphones: [
    { pattern: /noise\s*cancelling|noise\s*canceling|anc/i, type: "ANC Headphones" },
    { pattern: /wireless|bluetooth/i, type: "Wireless Headphones" },
    { pattern: /gaming/i, type: "Gaming Headphones" },
  ],
  smartWatch: [
    { pattern: /fitness\s*tracker|band/i, type: "Fitness Tracker" },
    { pattern: /smart\s*watch|smartwatch/i, type: "Smart Watch" },
    { pattern: /hybrid/i, type: "Hybrid Watch" },
  ],
  camera: [
    { pattern: /\bdslr\b/i, type: "DSLR" },
    { pattern: /mirrorless/i, type: "Mirrorless" },
    { pattern: /point\s*and\s*shoot/i, type: "Point & Shoot" },
    { pattern: /action\s*camera|gopro/i, type: "Action Camera" },
  ],
  tablet: [
    { pattern: /ipad|ipados/i, type: "iPad" },
    { pattern: /windows/i, type: "Windows Tablet" },
    { pattern: /android/i, type: "Android Tablet" },
  ],
  airCooler: [
    { pattern: /desert\s*cooler/i, type: "Desert Cooler" },
    { pattern: /personal\s*cooler/i, type: "Personal Cooler" },
    { pattern: /tower\s*cooler/i, type: "Tower Cooler" },
    { pattern: /window\s*cooler/i, type: "Window Cooler" },
  ],
  waterPurifier: [
    { pattern: /\bro\b/i, type: "RO Purifier" },
    { pattern: /\buv\b/i, type: "UV Purifier" },
    { pattern: /\buf\b/i, type: "UF Purifier" },
    { pattern: /gravity/i, type: "Gravity Purifier" },
  ],
  vacuumCleaner: [
    { pattern: /robot/i, type: "Robot Vacuum" },
    { pattern: /stick|cordless/i, type: "Stick Vacuum" },
    { pattern: /handheld|hand\s*vac/i, type: "Handheld Vacuum" },
    { pattern: /wet\s*dry|vacuum\s*cleaner/i, type: "Wet-Dry Vacuum" },
  ],
  dishwasher: [
    { pattern: /built[\s-]?in/i, type: "Built-in Dishwasher" },
    { pattern: /free[\s-]?standing/i, type: "Freestanding Dishwasher" },
    { pattern: /counter[\s-]?top|table[\s-]?top/i, type: "Countertop Dishwasher" },
  ],
  router: [
    { pattern: /mesh/i, type: "Mesh Router" },
    { pattern: /gaming/i, type: "Gaming Router" },
    { pattern: /wifi\s*6|wi-fi\s*6|802\.11ax/i, type: "WiFi 6 Router" },
    { pattern: /wifi\s*7|wi-fi\s*7/i, type: "WiFi 7 Router" },
  ],
  powerBank: [
    { pattern: /fast\s*charging|pd\s*charger|usb\s*[\s-]?c/i, type: "Fast Charging Power Bank" },
    { pattern: /solar/i, type: "Solar Power Bank" },
    { pattern: /wireless\s*charging/i, type: "Wireless Power Bank" },
  ],
  keyboard: [
    { pattern: /mechanical/i, type: "Mechanical Keyboard" },
    { pattern: /gaming/i, type: "Gaming Keyboard" },
    { pattern: /wireless|bluetooth/i, type: "Wireless Keyboard" },
    { pattern: /ergonomic/i, type: "Ergonomic Keyboard" },
  ],
  mouse: [
    { pattern: /gaming/i, type: "Gaming Mouse" },
    { pattern: /wireless|bluetooth/i, type: "Wireless Mouse" },
    { pattern: /ergonomic/i, type: "Ergonomic Mouse" },
    { pattern: /vertical/i, type: "Vertical Mouse" },
  ],
};

// Product variants — order matters: more specific patterns first
const VARIANT_PATTERNS = {
  mobile: [
    { pattern: /\bpro\s*max\b/i, variant: "Pro Max" },
    { pattern: /\bpromax\b/i, variant: "Pro Max" },
    { pattern: /\bpro\b/i, variant: "Pro" },
    { pattern: /\bplus\b|\+\b/i, variant: "Plus" },
    { pattern: /\bultra\b/i, variant: "Ultra" },
    { pattern: /\bmini\b/i, variant: "Mini" },
    { pattern: /\bse\b/i, variant: "SE" },
    { pattern: /\bfe\b/i, variant: "FE" },
    { pattern: /\blite\b/i, variant: "Lite" },
    { pattern: /\bneo\b/i, variant: "Neo" },
    { pattern: /\bmax\b/i, variant: "Max" },
    { pattern: /\bair\b/i, variant: "Air" },
    { pattern: /\bfold\b/i, variant: "Fold" },
    { pattern: /\bflip\b/i, variant: "Flip" },
    { pattern: /\bedge\b/i, variant: "Edge" },
  ],
  laptops: [
    { pattern: /\bpro\s*max\b/i, variant: "Pro Max" },
    { pattern: /\bpro\b/i, variant: "Pro" },
    { pattern: /\bmax\b/i, variant: "Max" },
    { pattern: /\bair\b/i, variant: "Air" },
    { pattern: /\bgaming\b/i, variant: "Gaming" },
    { pattern: /\bbusiness\b/i, variant: "Business" },
    { pattern: /\bultrabook\b/i, variant: "Ultrabook" },
    { pattern: /\bnotebook\b/i, variant: "Notebook" },
    { pattern: /\bstudio\b/i, variant: "Studio" },
    { pattern: /\bthinkpad\b/i, variant: "ThinkPad" },
    { pattern: /\binspiron\b/i, variant: "Inspiron" },
    { pattern: /\bxps\b/i, variant: "XPS" },
    { pattern: /\bspectre\b/i, variant: "Spectre" },
    { pattern: /\bpavilion\b/i, variant: "Pavilion" },
    { pattern: /\belitebook\b/i, variant: "EliteBook" },
    { pattern: /\bzenbook\b/i, variant: "ZenBook" },
    { pattern: /\bvivobook\b/i, variant: "VivoBook" },
    { pattern: /\bcreator\b/i, variant: "Creator" },
  ],
  tv: [
    { pattern: /\bpro\b/i, variant: "Pro" },
    { pattern: /\bair\b/i, variant: "Air" },
    { pattern: /\bthe\s*frame\b/i, variant: "The Frame" },
    { pattern: /\bsero\b/i, variant: "Sero" },
    { pattern: /\bserif\b/i, variant: "Serif" },
  ],
  smartWatch: [
    { pattern: /\bultra\b/i, variant: "Ultra" },
    { pattern: /\bpro\b/i, variant: "Pro" },
    { pattern: /\bse\b/i, variant: "SE" },
    { pattern: /\blte\b/i, variant: "LTE" },
    { pattern: /\bclassic\b/i, variant: "Classic" },
    { pattern: /\bactive\b/i, variant: "Active" },
  ],
  earbuds: [
    { pattern: /\bpro\b/i, variant: "Pro" },
    { pattern: /\bultra\b/i, variant: "Ultra" },
    { pattern: /\bairpods\s*pro\b/i, variant: "Pro" },
    { pattern: /\bairpods\b/i, variant: "AirPods" },
    { pattern: /\bbuds\s*pro\b/i, variant: "Pro" },
    { pattern: /\bbuds\s*fe\b/i, variant: "FE" },
    { pattern: /\blite\b/i, variant: "Lite" },
    { pattern: /\bneo\b/i, variant: "Neo" },
  ],
  headphones: [
    { pattern: /\bpro\b/i, variant: "Pro" },
    { pattern: /\bultra\b/i, variant: "Ultra" },
    { pattern: /\blite\b/i, variant: "Lite" },
    { pattern: /\bgaming\b/i, variant: "Gaming" },
  ],
  camera: [
    { pattern: /\bpro\b/i, variant: "Pro" },
    { pattern: /\bultra\b/i, variant: "Ultra" },
    { pattern: /\bmark\s*ii\b|\bmk2\b/i, variant: "Mark II" },
    { pattern: /\bmark\s*iii\b|\bmk3\b/i, variant: "Mark III" },
    { pattern: /\bmark\s*iv\b|\bmk4\b/i, variant: "Mark IV" },
  ],
  tablet: [
    { pattern: /\bpro\b/i, variant: "Pro" },
    { pattern: /\bair\b/i, variant: "Air" },
    { pattern: /\bmini\b/i, variant: "Mini" },
    { pattern: /\bultra\b/i, variant: "Ultra" },
    { pattern: /\bfe\b/i, variant: "FE" },
    { pattern: /\bplus\b/i, variant: "Plus" },
  ],
  speaker: [
    { pattern: /\bpro\b/i, variant: "Pro" },
    { pattern: /\bultra\b/i, variant: "Ultra" },
    { pattern: /\bmax\b/i, variant: "Max" },
    { pattern: /\bmini\b/i, variant: "Mini" },
  ],
  soundbar: [
    { pattern: /\bpro\b/i, variant: "Pro" },
    { pattern: /\bultra\b/i, variant: "Ultra" },
    { pattern: /\bmax\b/i, variant: "Max" },
  ],
};

const VALID_CATEGORIES = Object.keys(CATEGORY_KEYWORDS);
const STORES = ["amazon", "flipkart", "croma"];

const FALLBACK_KEYWORDS = {
  laptops: ["laptop", "notebook"],
  mobile: ["smartphone", "5g mobile", "android phone", "iphone"],
  tv: ["4k tv", "smart tv", "led tv"],
  washingMachine: ["washing machine", "front load washer", "fully automatic washing machine"],
  refrigerator: ["refrigerator", "fridge", "frost free refrigerator"],
  airConditioner: ["air conditioner", "split ac", "window ac", "inverter ac"],
  microwave: ["microwave", "microwave oven", "convection microwave"],
  monitor: ["monitor", "computer monitor", "gaming monitor"],
  printer: ["printer", "all in one printer", "laser printer"],
  speaker: ["bluetooth speaker", "wireless speaker", "home speaker"],
  soundbar: ["soundbar", "sound bar", "tv soundbar"],
  earbuds: ["wireless earbuds", "true wireless earbuds", "bluetooth earbuds"],
  headphones: ["headphones", "wireless headphones", "bluetooth headphones", "over ear headphones"],
  smartWatch: ["smart watch", "smartwatch", "fitness watch"],
  camera: ["camera", "dslr", "mirrorless camera", "point and shoot"],
  tablet: ["tablet", "android tablet", "ipad"],
  airCooler: ["air cooler", "desert cooler", "personal cooler"],
  waterPurifier: ["water purifier", "ro purifier", "uv purifier"],
  vacuumCleaner: ["vacuum cleaner", "robot vacuum", "stick vacuum"],
  dishwasher: ["dishwasher", "automatic dishwasher"],
  router: ["router", "wifi router", "gaming router", "mesh router"],
  powerBank: ["power bank", "portable charger", "usb power bank"],
  keyboard: ["keyboard", "gaming keyboard", "mechanical keyboard"],
  mouse: ["mouse", "gaming mouse", "wireless mouse"],
};

let _keywordUsage = {};

export function resetKeywordUsage() { _keywordUsage = {}; }

function ensureUsage(category) {
  if (!_keywordUsage[category]) _keywordUsage[category] = { primary: [], primaryIndex: 0, fallback: [], fallbackIndex: 0, allExhausted: false };
}

export function getKeywords(category) {
  ensureUsage(category);
  const usage = _keywordUsage[category];
  const primary = CATEGORY_KEYWORDS[category] || [];
  if (usage.primaryIndex < primary.length) {
    const kw = primary.slice(usage.primaryIndex);
    usage.primaryIndex = primary.length;
    usage.primary.push(...kw);
    return kw;
  }
  const fallback = FALLBACK_KEYWORDS[category] || [];
  if (usage.fallbackIndex < fallback.length) {
    const kw = fallback.slice(usage.fallbackIndex);
    usage.fallbackIndex = fallback.length;
    usage.fallback.push(...kw);
    return kw;
  }
  usage.allExhausted = true;
  return [];
}

export function getNextKeyword(category) {
  ensureUsage(category);
  const usage = _keywordUsage[category];
  const primary = CATEGORY_KEYWORDS[category] || [];
  if (usage.primaryIndex < primary.length) {
    const kw = primary[usage.primaryIndex];
    usage.primaryIndex++;
    usage.primary.push(kw);
    return kw;
  }
  const fallback = FALLBACK_KEYWORDS[category] || [];
  if (usage.fallbackIndex < fallback.length) {
    const kw = fallback[usage.fallbackIndex];
    usage.fallbackIndex++;
    usage.fallback.push(kw);
    return kw;
  }
  usage.allExhausted = true;
  return null;
}

export function isExhausted(category) {
  ensureUsage(category);
  return _keywordUsage[category].allExhausted;
}

export function getCategoryLabel(category) {
  return CATEGORY_LABELS[category] || category;
}

export function getProductType(category) {
  return CATEGORY_PRODUCT_TYPES[category] || category;
}

export function getCategoryNames() {
  return Object.keys(CATEGORY_KEYWORDS);
}

export function getFallbackKeywords(category) {
  return FALLBACK_KEYWORDS[category] || [];
}

export function getProductSubtypes(category) {
  return PRODUCT_SUBTYPES[category] || [];
}

export function detectProductSubtype(title, category) {
  if (!title) return "";
  const subtypes = PRODUCT_SUBTYPES[category] || [];
  for (const st of subtypes) {
    if (st.pattern.test(title)) return st.type;
  }
  return "";
}

export function detectVariant(title, category) {
  if (!title) return "";
  const patterns = VARIANT_PATTERNS[category] || [];
  for (const vp of patterns) {
    if (vp.pattern.test(title)) return vp.variant;
  }
  return "";
}

export function markAllKeywordsUsed(category) {
  if (!_keywordUsage[category]) _keywordUsage[category] = { primary: [], primaryIndex: 0, fallback: [], fallbackIndex: 0, allExhausted: false };
  _keywordUsage[category].allExhausted = true;
  _keywordUsage[category].primaryIndex = (CATEGORY_KEYWORDS[category] || []).length;
  _keywordUsage[category].fallbackIndex = (FALLBACK_KEYWORDS[category] || []).length;
}

export { VALID_CATEGORIES, STORES, CATEGORY_KEYWORDS, FALLBACK_KEYWORDS, VARIANT_PATTERNS };
