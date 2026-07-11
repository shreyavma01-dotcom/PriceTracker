function extractModelNumberFromTitle(title) {
  if (!title) return "";
  const n = title.trim();
  let m = n.match(/\b([A-Z0-9]{2,}[-\/][A-Z0-9\/-]{3,})\b/);
  if (m) return m[1].toUpperCase();
  m = n.match(/\b([A-Z]{2,}\d{2,}[A-Z0-9]{0,8})\b/);
  if (m) return m[1].toUpperCase();
  m = n.match(/(?:model|model\s*no|part\s*no)[:\s]*([A-Z0-9][A-Z0-9-]{2,})/i);
  if (m) return m[1].toUpperCase();
  return "";
}

const CATEGORY_FIELDS = {
  "mobile phone": ["processor", "gpu", "ram", "storage", "battery", "screenSize", "refreshRate", "resolution", "os", "network", "is5g", "color", "modelNumber", "series"],
  smartphone: ["processor", "gpu", "ram", "storage", "battery", "screenSize", "refreshRate", "resolution", "os", "network", "is5g", "color", "modelNumber", "series"],
  laptop: ["processor", "gpu", "ram", "storage", "screenSize", "resolution", "refreshRate", "os", "weight", "battery", "modelNumber", "series", "color"],
  notebook: ["processor", "gpu", "ram", "storage", "screenSize", "resolution", "refreshRate", "os", "weight", "battery", "modelNumber", "series"],
  television: ["screenSize", "resolution", "refreshRate", "displayType", "smartTvOs", "hdr", "panelType", "modelNumber", "series", "hdmi"],
  tv: ["screenSize", "resolution", "refreshRate", "displayType", "smartTvOs", "hdr", "panelType", "modelNumber", "series", "hdmi"],
  monitor: ["screenSize", "resolution", "refreshRate", "panelType", "modelNumber", "series", "interface", "aspectRatio"],
  display: ["screenSize", "resolution", "refreshRate", "panelType", "modelNumber", "series", "interface", "aspectRatio"],
  camera: ["megapixels", "sensorType", "cameraType", "lensMount", "resolution", "modelNumber", "series", "iso", "shutterSpeed"],
  mirrorless: ["megapixels", "sensorType", "cameraType", "lensMount", "resolution", "modelNumber", "series", "iso", "shutterSpeed"],
  dslr: ["megapixels", "sensorType", "cameraType", "lensMount", "resolution", "modelNumber", "series", "iso"],
  audio: ["driverSize", "wireless", "bluetoothVersion", "battery", "modelNumber", "series", "color", "noiseCancelling", "impedance"],
  headphone: ["driverSize", "wireless", "bluetoothVersion", "battery", "modelNumber", "series", "color", "noiseCancelling", "impedance"],
  speaker: ["driverSize", "wireless", "bluetoothVersion", "battery", "modelNumber", "series", "powerOutput", "channels"],
  earbuds: ["driverSize", "wireless", "bluetoothVersion", "battery", "modelNumber", "series", "color", "noiseCancelling"],
  tablet: ["processor", "gpu", "ram", "storage", "screenSize", "resolution", "battery", "os", "modelNumber", "series", "color", "connectivity"],
  ipad: ["processor", "gpu", "ram", "storage", "screenSize", "resolution", "battery", "os", "modelNumber", "series", "color", "connectivity"],
  watch: ["dialSize", "strapMaterial", "gps", "bluetooth", "battery", "modelNumber", "series", "waterResistance", "displayType", "os"],
  "smart watch": ["dialSize", "strapMaterial", "gps", "bluetooth", "battery", "modelNumber", "series", "waterResistance", "displayType", "os"],
  wearable: ["dialSize", "strapMaterial", "gps", "bluetooth", "battery", "modelNumber", "series", "waterResistance", "displayType", "os"],
  fashion: ["size", "color", "fabric", "fit", "sleeve", "pattern", "material", "gender", "brand", "modelNumber"],
  clothing: ["size", "color", "fabric", "fit", "sleeve", "pattern", "material", "gender", "brand"],
  shoes: ["size", "color", "material", "gender", "brand", "modelNumber"],
  beauty: ["volume", "shade", "skinType", "fragrance", "brand", "modelNumber", "capacity"],
  books: ["isbn", "author", "publisher", "edition", "language", "format", "pages"],
  gaming: ["platform", "edition", "genre", "modelNumber", "series", "capacity"],
  console: ["platform", "edition", "modelNumber", "series", "storage"],
  sports: ["sportType", "material", "size", "color", "weight", "modelNumber"],
  health: ["quantity", "packSize", "capacity", "modelNumber", "brand"],
  "health care": ["quantity", "packSize", "capacity", "modelNumber", "brand"],
  home: ["capacity", "dimensions", "material", "color", "modelNumber", "series", "weight"],
  "home appliance": ["capacity", "dimensions", "material", "modelNumber", "series", "energyRating", "loadType", "doorType"],
  refrigerator: ["capacity", "dimensions", "doorType", "energyRating", "modelNumber", "series", "defrostType"],
  "washing machine": ["capacity", "dimensions", "loadType", "energyRating", "modelNumber", "series", "spinSpeed"],
  "air conditioner": ["capacity", "dimensions", "energyRating", "modelNumber", "series", "tonnage"],
  office: ["modelNumber", "series", "color", "material", "weight", "capacity"],
  "memory card": ["capacity", "speedClass", "uhsRating", "formFactor", "readSpeed", "writeSpeed", "modelNumber", "series"],
  ssd: ["capacity", "formFactor", "interface", "nandType", "readSpeed", "writeSpeed", "modelNumber", "series"],
  "hard drive": ["capacity", "formFactor", "interface", "rpm", "modelNumber", "series"],
  "power bank": ["capacity", "battery", "modelNumber", "series", "color", "quickCharge"],
  ram: ["capacity", "type", "speed", "modelNumber", "series"],
  "graphics card": ["gpu", "vram", "modelNumber", "series", "interface"],
  cpu: ["processor", "coreCount", "threadCount", "socket", "modelNumber", "series"],
  router: ["speed", "bands", "ports", "modelNumber", "series"],
  charger: ["capacity", "modelNumber", "compatibility", "quickCharge", "portCount"],
  accessories: ["modelNumber", "series", "color", "material", "compatibility", "capacity"],
  toys: ["modelNumber", "series", "brand", "material", "ageGroup", "color"],
  uncategorized: ["modelNumber", "brand", "color"],
};

function getFieldsForCategory(cat) {
  if (!cat) return CATEGORY_FIELDS.uncategorized;
  const c = cat.toLowerCase().trim();
  for (const [key, fields] of Object.entries(CATEGORY_FIELDS)) {
    if (c.includes(key) || key.includes(c)) return fields;
  }
  return CATEGORY_FIELDS.uncategorized;
}

function extractAttributes(title) {
  if (!title) return {};
  const attrs = {};
  const m_model = title.match(/(?:^|\s)([A-Z0-9]{3,}[-\/][A-Z0-9\/-]{3,})(?:\s|$)/);
  if (m_model) attrs.modelNumber = m_model[1].toUpperCase();
  const m_ram = title.match(/(\d+)\s*GB\s*(?:LP?DDR[45]?\s*)?(?:RAM|Memory|Ram)/i) || title.match(/(?:RAM|Memory|Ram)[:\s]*(\d+)\s*GB/i);
  if (m_ram) attrs.ram = m_ram[1] + "GB";
  const m_storage = title.match(/(\d+)\s*(?:TB|GB)\s*(?:SSD|HDD|Storage|storage)/i) || title.match(/(?:SSD|HDD|Storage)[:\s]*(\d+)\s*(TB|GB)/i);
  if (m_storage) attrs.storage = `${m_storage[1]}${m_storage[2] || "GB"}`;
  const m_ssd = title.match(/(\d+)\s*(?:TB|GB)\s*SSD/i);
  if (m_ssd) attrs.ssd = `${m_ssd[1]}${m_ssd[2] || "GB"}`;
  const m_cpu = title.match(/(Intel\s+\w+\s+\w+(?:-\w+)?|AMD\s+\w+(?:\s+\w+)?|Apple\s+M\d)/i);
  if (m_cpu) attrs.processor = m_cpu[1].replace(/\s+/g, " ").trim();
  const m_gpu = title.match(/(NVIDIA\s+\S+(?:\s+\S+)?|AMD\s+Radeon\s+\S+|Intel\s+(?:Arc|Iris|UHD|HD)\s+\S+|Apple\s+GPU)/i);
  if (m_gpu) attrs.gpu = m_gpu[1].replace(/\s+/g, " ").trim();
  const m_screen = title.match(/(\d+\.?\d*)\s*(?:-inch|inch|"|\")\s*(?:FHD|HD|4K|UHD)?/i);
  if (m_screen) attrs.screenSize = m_screen[1];
  const m_battery = title.match(/(\d+)\s*mAh/i);
  if (m_battery) attrs.battery = m_battery[0];
  const m_color = title.match(/\((.*?)\)/);
  if (m_color) {
    const colors = ["Black", "White", "Silver", "Gold", "Blue", "Red", "Green", "Grey", "Gray", "Space", "Midnight", "Starlight", "Purple", "Pink", "Orange", "Yellow", "Brown", "Rose"];
    const found = colors.find(c => m_color[1].toLowerCase().includes(c.toLowerCase()));
    if (found) attrs.color = found;
  }
  const m_brand = title.match(/^(Samsung|Apple|Lenovo|HP|Dell|ASUS|Acer|Xiaomi|OnePlus|realme|Oppo|Vivo|Nothing|boAt|Noise|Fire-Boltt|JBL|Sony|LG|Panasonic|Toshiba|Godrej|Whirlpool|IFB|Haier|Mivi|pTron|Boult|Zebronics|Portronics|logitech)\b/i);
  if (m_brand) attrs.brand = m_brand[1];
  const m_series = title.match(/(?:^|\s)((?:Galaxy|ThinkPad|IdeaPad|Legion|Yoga|Inspiron|XPS|Vivo|ROG|TUF|Zen|Swift|Aspire|Predator|Surface|MacBook|AirPods|Pixel|Nord|One|Edge|NARZO|realme)\s*\w*)/i);
  if (m_series) attrs.series = m_series[1].replace(/\s+/g, " ").trim();
  const m_os = title.match(/\b(Windows\s*\d+|macOS|iOS|Android|HarmonyOS)\b/i);
  if (m_os) attrs.os = m_os[1];
  const m_res = title.match(/(\d{3,4}\s*[x×]\s*\d{3,4})/i);
  if (m_res) attrs.resolution = m_res[1].replace(/\s+/g, "").replace("×", "x");
  const m_refresh = title.match(/(\d+)\s*Hz/i);
  if (m_refresh) attrs.refreshRate = m_refresh[0];
  const m_panel = title.match(/\b(OLED|AMOLED|IPS|LCD|LED|Mini-LED|QLED|Super AMOLED|Dynamic AMOLED)\b/i);
  if (m_panel) { attrs.panelType = m_panel[1]; attrs.panel = m_panel[1]; }
  const m_camera = title.match(/(\d+)\s*MP/i);
  if (m_camera) attrs.megapixels = m_camera[0];
  return attrs;
}

export function extractComparisonAttributes(product) {
  const title = product.name || product.normalizedTitle || product.title || "";
  const enriched = extractAttributes(title);
  const category = product.category || enriched.category || "";
  const catFields = getFieldsForCategory(category);

  const base = {
    brand: product.brand || enriched.brand || "",
    category,
    subCategory: product.subCategory || product.productType || enriched.productType || "",
    productType: product.productType || enriched.productType || "",
    series: product.series || enriched.series || "",
    model: enriched.model || "",
    modelNumber: product.modelNumber || enriched.modelNumber || extractModelNumberFromTitle(title) || "",
    processor: product.processor || enriched.processor || "",
    gpu: product.gpu || enriched.gpu || "",
    ram: product.ram || enriched.ram || "",
    storage: product.storage || enriched.storage || "",
    screenSize: product.screenSize || product.displaySize || enriched.displaySize || "",
    resolution: product.resolution || enriched.resolution || "",
    refreshRate: product.refreshRate || enriched.refreshRate || "",
    panelType: product.panelType || enriched.panel || "",
    battery: product.battery || enriched.battery || "",
    os: product.os || enriched.os || "",
    network: product.network || "",
    connectivity: product.connectivity || "",
    color: product.color || enriched.color || "",
    capacity: product.capacity || enriched.capacity || "",
    variant: product.variant || "",
    sku: product.sku || "",
    asin: product.asin || "",
    gtin: product.gtin || "",
    cardType: product.cardType || enriched.cardType || "",
    readSpeed: product.readSpeed || enriched.readSpeed || "",
    writeSpeed: product.writeSpeed || enriched.writeSpeed || "",
    camera: product.camera || "",
    is5g: !!(product.is5g || enriched.is5g),
    displayType: enriched.displayType || "",
    smartTvOs: enriched.smartTvOs || "",
    hdr: enriched.hdr || "",
    starRating: enriched.starRating || "",
    loadType: enriched.loadType || "",
    doorType: enriched.doorType || "",
    speedClass: product.speedClass || enriched.speedClass || "",
    uhsRating: product.uhsRating || enriched.uhsRating || "",
    interface: product.interface || enriched.interface || "",
    formFactor: product.formFactor || enriched.formFactor || "",
    nandType: product.nandType || enriched.nandType || "",
    lensMount: enriched.lensMount || "",
    cameraType: enriched.cameraType || "",
    megapixels: enriched.megapixels || "",
    waterResistance: enriched.waterResistance || "",
    weight: enriched.weight || "",
    dimensions: enriched.dimensions || "",
    energyRating: enriched.energyRating || "",
    material: enriched.material || "",
    gender: enriched.gender || "",
    size: enriched.size || "",
    fit: enriched.fit || "",
    pattern: enriched.pattern || "",
    fabric: enriched.fabric || "",
    sleeve: enriched.sleeve || "",
    shade: enriched.shade || "",
    volume: enriched.volume || "",
    fragrance: enriched.fragrance || "",
    skinType: enriched.skinType || "",
    isbn: enriched.isbn || "",
    author: enriched.author || "",
    publisher: enriched.publisher || "",
    edition: enriched.edition || "",
    language: enriched.language || "",
    format: enriched.format || "",
    platform: enriched.platform || "",
    edition: enriched.edition || "",
    sportType: enriched.sportType || "",
    quantity: enriched.quantity || "",
    packSize: enriched.packSize || "",
    dialSize: enriched.dialSize || "",
    strapMaterial: enriched.strapMaterial || "",
    gps: enriched.gps || "",
    bluetooth: enriched.bluetooth || "",
    noiseCancelling: enriched.noiseCancelling || "",
    driverSize: enriched.driverSize || "",
    bluetoothVersion: enriched.bluetoothVersion || "",
    wireless: enriched.wireless || "",
    compatibility: enriched.compatibility || "",
    sensorType: enriched.sensorType || "",
    iso: enriched.iso || "",
    powerOutput: enriched.powerOutput || "",
    channels: enriched.channels || "",
    tonnage: enriched.tonnage || "",
    spinSpeed: enriched.spinSpeed || "",
    defrostType: enriched.defrostType || "",
    rpm: enriched.rpm || "",
    vram: enriched.vram || "",
    coreCount: enriched.coreCount || "",
    threadCount: enriched.threadCount || "",
    socket: enriched.socket || "",
    quickCharge: enriched.quickCharge || "",
    portCount: enriched.portCount || "",
    ageGroup: enriched.ageGroup || "",
    aspectRatio: enriched.aspectRatio || "",
    impedance: enriched.impedance || "",
  };

  return base;
}
