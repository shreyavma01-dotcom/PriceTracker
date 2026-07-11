const SPEC_LABEL_MAP = [
  // Brand / Model / Series
  { re: /^(brand|manufacturer|make)$/i, field: "brand" },
  { re: /^(model\s*(no|number)?|model\s*name|product\s*model|modelnumber|item\s*model\s*number)$/i, field: "modelNumber" },
  { re: /^(sku|part\s*number|product\s*code|seller\s*sku|stock\s*code)$/i, field: "sku" },
  { re: /^(mpn|manufacturer\s*part\s*number|mfr\s*part\s*no|manufacturer\s*code)$/i, field: "mpn" },
  { re: /^(upc|universal\s*product\s*code|upc\s*code)$/i, field: "upc" },
  { re: /^(gtin|global\s*trade\s*item\s*number|gtin13|gtin12|gtin14)$/i, field: "gtin" },
  { re: /^(ean|european\s*article\s*number|ean\s*code)$/i, field: "ean" },
  { re: /^(isbn|international\s*standard\s*book\s*number)$/i, field: "isbn" },
  { re: /^(series|model\s*name|product\s*series|modelname)$/i, field: "series" },
  { re: /^(color|colour|body\s*color|frame\s*color)$/i, field: "color" },

  // TV
  { re: /^(screen\s*size|display\s*size|diagonal|screen\s*dimension|tv\s*size|inch)/i, field: "screenSize" },
  { re: /^(display\s*technology|display\s*type|panel\s*type|screen\s*type|panel\s*technology|display\s*technolog|tv\s*technology)/i, field: "displayTechnology" },
  { re: /^(resolution|display\s*resolution|screen\s*resolution|native\s*resolution|video\s*resolution)/i, field: "resolution" },
  { re: /^(refresh\s*rate|refresh\s*rate\s*(\d+)|screen\s*refresh\s*rate|motion\s*rate|picture\s*rate)/i, field: "refreshRate" },
  { re: /^(hdr|hdr\s*(\d+)|high\s*dynamic\s*range|dolby\s*vision|hdr\s*support|hdr10)/i, field: "hdrSupport" },
  { re: /^(operating\s*system|os|smart\s*tv\s*platform|platform|tv\s*os|software)/i, field: "operatingSystem" },
  { re: /^(processor|cpu|chipset|processor\s*type|cpu\s*type|processor\s*model|processor\s*brand|smart\s*processor|picture\s*processor)/i, field: "processor" },
  { re: /^(ram|memory|system\s*memory|installed\s*ram|memory\s*size|total\s*ram)/i, field: "ram" },
  { re: /^(storage|internal\s*storage|flash\s*memory|total\s*storage|storage\s*capacity|hard\s*drive|hard\s*disk|hdd|ssd)/i, field: "storage" },
  { re: /^(audio\s*output|sound\s*output|audio\s*power|speaker\s*output|total\s*audio\s*output|audio\s*rating)/i, field: "audioOutput" },
  { re: /^(speaker\s*config|speaker\s*configuration|speaker\s*type|speaker\s*system|number\s*of\s*speakers|sound\s*system|audio\s*configuration)/i, field: "speakerConfig" },
  { re: /^(hdmi\s*(\d+|ports)?|hdmi\s*port|number\s*of\s*hdmi\s*ports|hdmi\s*input)/i, field: "hdmiPorts" },
  { re: /^(usb\s*(\d+|ports)?|usb\s*port|number\s*of\s*usb\s*ports)/i, field: "usbPorts" },
  { re: /^(wi.?fi|wifi|wireless\s*lan|wireless\s*connectivity|wireless\s*network|network\s*standard)/i, field: "wifi" },
  { re: /^(bluetooth|bt|bluetooth\s*version)/i, field: "bluetooth" },
  { re: /^(chromecast|airplay|screen\s*mirroring|miracast|dlna|screen\s*cast|cast)/i, field: "chromecastAirplay" },
  { re: /^(voice\s*assistant|voice\s*control|smart\s*assistant|alexa|google\s*assistant)/i, field: "voiceAssistant" },
  { re: /^(power\s*consumption|power\s*usage|power\s*rating|energy\s*consumption|power|electricity)/i, field: "powerConsumption" },
  { re: /^(wall\s*mount|vesa|mount\s*pattern|wall\s*mountable)/i, field: "wallMountSupport" },
  { re: /^(dimensions|product\s*dimensions|size|product\s*size|shipping\s*dimensions|box\s*dimensions)/i, field: "dimensions" },
  { re: /^(weight|product\s*weight|item\s*weight|shipping\s*weight|gross\s*weight|net\s*weight)/i, field: "weight" },
  { re: /^(warranty|manufacturer\s*warranty|warranty\s*type|warranty\s*period|guarantee)/i, field: "warranty" },

  // Laptop
  { re: /^(processor\s*gen|processor\s*generation|cpu\s*gen|chipset\s*gen|generation)/i, field: "processorGeneration" },
  { re: /^(gpu|graphics|graphics\s*card|graphics\s*processor|video\s*card|dedicated\s*graphics|graphics\s*type|gpu\s*type)/i, field: "gpu" },
  { re: /^(ram\s*type|memory\s*type|ddr)/i, field: "ramType" },
  { re: /^(ram\s*expandable|memory\s*expandable|expandable\s*memory|max\s*memory|memory\s*upgrade)/i, field: "ramExpandable" },
  { re: /^(storage\s*type|hard\s*drive\s*type|ssd\s*type|storage\s*interface|drive\s*type)/i, field: "storageType" },
  { re: /^(display\s*size|screen\s*size|screen\s*dimension|diagonal)/i, field: "displaySize" },
  { re: /^(display\s*type|screen\s*type|panel\s*type|display\s*technology|touchscreen|touch\s*screen|lcd|led|oled|ips)/i, field: "displayType" },
  { re: /^(brightness|screen\s*brightness|display\s*brightness|nits|luminance)/i, field: "brightness" },
  { re: /^(keyboard|keyboard\s*type|keyboard\s*backlight|backlit\s*keyboard|keyboard\s*language)/i, field: "keyboard" },
  { re: /^(operating\s*system|os|preloaded\s*os|os\s*architecture)/i, field: "operatingSystem" },
  { re: /^(webcam|camera|front\s*camera|laptop\s*camera|built.?in\s*camera)/i, field: "webcam" },
  { re: /^(battery|battery\s*capacity|battery\s*type|battery\s*cell|power\s*battery|batteries)/i, field: "battery" },
  { re: /^(fast\s*charging|quick\s*charge|rapid\s*charge|fast\s*charge|super\s*charge)/i, field: "fastCharging" },
  { re: /^(ports|connectivity|i\/o\s*ports|input\s*output\s*ports|expansion\s*slots|interfaces)/i, field: "ports" },

  // Mobile
  { re: /^(model|model\s*name|phone\s*name|device\s*name)/i, field: "model" },
  { re: /^(chipset|soc|mobile\s*platform|processor\s*chipset)/i, field: "chipset" },
  { re: /^(rear\s*camera|back\s*camera|primary\s*camera|main\s*camera|camera\s*setup|rear\s*cam|camera\s*rear)/i, field: "rearCamera" },
  { re: /^(front\s*camera|selfie\s*camera|secondary\s*camera|front\s*cam|camera\s*front)/i, field: "frontCamera" },
  { re: /^(wireless\s*charging|wireless\s*charge)/i, field: "wirelessCharging" },
  { re: /^(sim\s*type|sim|sim\s*slot|sim\s*configuration)/i, field: "simType" },
  { re: /^(5g|5g\s*support|network|cellular|generation|network\s*type|mobile\s*network)/i, field: "g5Support" },
  { re: /^(fingerprint|fingerprint\s*sensor|side\s*fingerprint|in.?display\s*fingerprint)/i, field: "fingerprintSensor" },
  { re: /^(face\s*unlock|face\s*id|facial\s*recognition)/i, field: "faceUnlock" },
  { re: /^(ip\s*rating|water\s*resist|waterproof|dust\s*resist|ingress\s*protection|splash\s*resist)/i, field: "ipRating" },

  // Washing Machine
  { re: /^(capacity|wash\s*load|load\s*capacity|washing\s*capacity|full\s*load|net\s*capacity)/i, field: "capacity" },
  { re: /^(loading\s*type|load\s*type|loading|wash\s*type|wash\s*method|loading\s*style)/i, field: "loadingType" },
  { re: /^(wash\s*programs|programs|wash\s*modes|washing\s*programs|cycles|wash\s*cycles|number\s*of\s*programs|programs\s*and\s*features)/i, field: "washPrograms" },
  { re: /^(spin\s*speed|max\s*spin\s*speed|spin|rpm|maximum\s*spin\s*speed|wash\s*rpm)/i, field: "spinSpeed" },
  { re: /^(body\s*material|drum\s*material|tub\s*material|washer\s*material|drum\s*type)/i, field: "drumMaterial" },

  // Refrigerator
  { re: /^(total\s*capacity|net\s*capacity|refrigerator\s*capacity|storage\s*capacity|fridge\s*capacity)/i, field: "capacity" },
  { re: /^(door\s*type|doors|number\s*of\s*doors|type\s*of\s*doors|door\s*design|door\s*style)/i, field: "doorType" },
  { re: /^(frost\s*type|defrost\s*type|frost\s*free|no\s*frost|defrost|auto\s*defrost|cooling\s*type)/i, field: "frostType" },
  { re: /^(compressor|compressor\s*type|inverter\s*compressor|compressor\s*technology)/i, field: "compressorType" },
  { re: /^(shelf\s*material|shelves|shelf\s*type|shelf\s*construction)/i, field: "shelfMaterial" },
  { re: /^(star\s*rating|energy\s*rating|energy\s*star|energy\s*efficiency)/i, field: "energyRating" },

  // Electronics - Audio
  { re: /^(connectivity|connectivity\s*type|connection\s*type|wireless\s*connectivity)/i, field: "connectivity" },
  { re: /^(driver\s*unit|driver|driver\s*size|driver\s*type|speaker\s*driver)/i, field: "driverUnit" },
  { re: /^(frequency|frequency\s*response|frequency\s*range)/i, field: "frequencyResponse" },
  { re: /^(impedance|ohms)/i, field: "impedance" },
  { re: /^(noise\s*cancellation|noise\s*cancelling|anc|active\s*noise\s*cancellation|noise\s*reduction)/i, field: "noiseCancellation" },
  { re: /^(battery\s*life|battery\s*backup|playback\s*time|talk\s*time|standby\s*time|music\s*time)/i, field: "batteryLife" },
  { re: /^(charging\s*case|case\s*battery|case|carry\s*case|charging\s*dock)/i, field: "chargingCase" },
  { re: /^(water\s*resist|waterproof|ip\s*rating|sweat\s*resist)/i, field: "waterResistance" },

  // Electronics - Camera
  { re: /^(sensor|sensor\s*size|sensor\s*type|image\s*sensor)/i, field: "sensor" },
  { re: /^(zoom|optical\s*zoom|digital\s*zoom|zoom\s*type|focal\s*length)/i, field: "zoom" },
  { re: /^(megapixel|mp|effective\s*pixels|total\s*pixels)/i, field: "megapixel" },

  // Electronics - Display (generic)
  { re: /^(display\s*resolution|screen\s*resolution|pixel\s*density|ppi)/i, field: "screenResolution" },
  { re: /^(refresh\s*rate|screen\s*refresh\s*rate)/i, field: "refreshRate" },

  // Electronics - General
  { re: /^(compatible|compatibility|compatible\s*models|supported\s*devices)/i, field: "compatibility" },
  { re: /^(usage|usage\s*type|recommended\s*use|ideal\s*for)/i, field: "usageType" },
];

export function mapSpecLabel(label) {
  if (!label) return null;
  const cleaned = label.trim().replace(/\s+/g, " ");
  for (const entry of SPEC_LABEL_MAP) {
    if (entry.re.test(cleaned)) return entry.field;
  }
  return null;
}

export function parseSpecTable($, rowSelector, labelSelector, valueSelector) {
  const specs = {};
  $(rowSelector).each((_, row) => {
    const label = $(row).find(labelSelector).text().trim();
    const value = $(row).find(valueSelector).text().trim();
    if (label && value && value !== "-" && value !== "N/A") {
      const field = mapSpecLabel(label);
      if (field) {
        const existing = specs[field];
        if (!existing || value.length > existing.length) {
          specs[field] = value;
        }
      }
    }
  });
  return specs;
}

export function parseSpecJSONLD($) {
  const specs = {};
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const data = JSON.parse($(el).text());
      const items = Array.isArray(data) ? data : [data];
      for (const item of items) {
        if (item["@type"] === "Product" || item["@type"] === "ProductGroup") {
          if (item.brand?.name) specs.brand = item.brand.name;
          if (item.mpn) specs.mpn = item.mpn;
          if (item.sku) specs.sku = item.sku;
          if (item.model) specs.model = item.model;
          if (item.gtin13) specs.gtin = item.gtin13;
          if (item.gtin12) specs.gtin = specs.gtin || item.gtin12;
          if (item.gtin14) specs.gtin = specs.gtin || item.gtin14;
          if (item.gtin) specs.gtin = specs.gtin || item.gtin;
          if (item.upc) specs.upc = item.upc;
          if (item.ean) specs.ean = item.ean;
          if (item.isbn) specs.isbn = item.isbn;
          if (item.description) specs.series = specs.series || item.description.slice(0, 100);
          if (item.color) specs.color = item.color;
        }
      }
    } catch {}
  });
  return specs;
}

export function normalizeIdentifiers(specs) {
  for (const key of ["gtin", "gtin13", "gtin12", "gtin14", "upc", "ean", "isbn"]) {
    if (specs[key]) {
      const cleaned = String(specs[key]).replace(/\D/g, "");
      if (cleaned) specs[key] = cleaned;
    }
  }
  if (!specs.modelNumber) specs.modelNumber = specs.mpn || specs.sku || "";
  return specs;
}

export { SPEC_LABEL_MAP };
