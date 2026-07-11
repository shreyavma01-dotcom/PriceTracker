import { info } from "../Logger.js";
import { detectProductSubtype, detectVariant, getCategoryLabel, getCategoryNames } from "../KeywordManager.js";
import {
  normalizeModelNumber,
  normalizeRAM,
  normalizeStorage,
  normalizeScreenSize,
  normalizeCPU,
  normalizeGPU,
  normalizePower,
  normalizeIdentifier,
  normalizeCapacity,
  normalizeRefreshRate,
  normalizeColor,
  normalizeWiFiVersion,
} from "./Normalizer.js";

// Build reverse map: normalized label -> internal key
const LABEL_TO_KEY = {};
for (const key of getCategoryNames()) {
  const label = getCategoryLabel(key);
  LABEL_TO_KEY[label.toLowerCase().replace(/\s+/g, "")] = key;
}

// ─── Result helpers ───

function accept(matched, reason, detail, confidence = 100) {
  return { match: true, confidence, reason, detail, matched, rejected: [] };
}

function reject$1(reason, detail, rejected) {
  return { match: false, confidence: 0, reason, detail, matched: [], rejected };
}

// ─── Laptop ───

function matchLaptop(a, b, aAttrs, bAttrs) {
  const matched = [];

  const mnA = normalizeModelNumber(aAttrs.manufacturerModel);
  const mnB = normalizeModelNumber(bAttrs.manufacturerModel);
  if (mnA && mnB) {
    if (mnA !== mnB) return reject$1("Model Number mismatch", mnA + " vs " + mnB, ["Model Number"]);
    matched.push("Model Number");
  } else if (mnA || mnB) {
    return reject$1("Model Number missing", "Only one side has model number: " + (mnA || mnB), ["Model Number"]);
  } else {
    return reject$1("Model Number missing on both", "Cannot match without model number", ["Model Number"]);
  }

  const cpuA = normalizeCPU(aAttrs.cpuFull || aAttrs.cpuBrand);
  const cpuB = normalizeCPU(bAttrs.cpuFull || bAttrs.cpuBrand);
  if (cpuA.brand && cpuB.brand) {
    if (cpuA.brand !== cpuB.brand) return reject$1("CPU Brand mismatch", cpuA.brand + " vs " + cpuB.brand, ["CPU"]);
    if (cpuA.family !== cpuB.family) return reject$1("CPU Family mismatch", cpuA.family + " vs " + cpuB.family, ["CPU"]);
    if (cpuA.model && cpuB.model && cpuA.model !== cpuB.model) return reject$1("CPU Model mismatch", cpuA.model + " vs " + cpuB.model, ["CPU"]);
    matched.push("CPU");
  }

  const gpuA = normalizeGPU(aAttrs.gpuFull || aAttrs.gpuFamily);
  const gpuB = normalizeGPU(bAttrs.gpuFull || bAttrs.gpuFamily);
  if (gpuA.family && gpuB.family) {
    if (gpuA.family !== gpuB.family || gpuA.model !== gpuB.model) return reject$1("GPU mismatch", gpuA.full + " vs " + gpuB.full, ["GPU"]);
    matched.push("GPU");
  }

  const ramA = normalizeRAM(aAttrs.ramFull || aAttrs.ramAmount);
  const ramB = normalizeRAM(bAttrs.ramFull || bAttrs.ramAmount);
  if (ramA.amount && ramB.amount) {
    if (ramA.amount !== ramB.amount) return reject$1("RAM mismatch", ramA.amount + "GB vs " + ramB.amount + "GB", ["RAM"]);
    matched.push("RAM");
  }

  const storageA = normalizeStorage(aAttrs.storageFull || aAttrs.storageAmount);
  const storageB = normalizeStorage(bAttrs.storageFull || bAttrs.storageAmount);
  if (storageA.amount && storageB.amount) {
    if (storageA.amount !== storageB.amount) return reject$1("Storage mismatch", storageA.amount + "GB vs " + storageB.amount + "GB", ["Storage"]);
    matched.push("Storage");
  }

  const ssA = normalizeScreenSize(aAttrs.screenSizeFull || aAttrs.screenSizeValue);
  const ssB = normalizeScreenSize(bAttrs.screenSizeFull || bAttrs.screenSizeValue);
  if (ssA.value && ssB.value) {
    if (Math.abs(ssA.value - ssB.value) > 0.5) return reject$1("Display Size mismatch", ssA.value + '" vs ' + ssB.value + '"', ["Display Size"]);
    matched.push("Display Size");
  }

  return accept(matched, "All laptop specs match", matched.join(", "));
}

// ─── Mobile ───

function matchMobile(a, b, aAttrs, bAttrs) {
  const matched = [];

  const mnA = normalizeModelNumber(aAttrs.manufacturerModel);
  const mnB = normalizeModelNumber(bAttrs.manufacturerModel);
  if (mnA && mnB) {
    if (mnA !== mnB) return reject$1("Model Number mismatch", mnA + " vs " + mnB, ["Model Number"]);
    matched.push("Model Number");
  } else if (mnA || mnB) {
    return reject$1("Model Number missing", "Only one side has model number: " + (mnA || mnB), ["Model Number"]);
  } else {
    return reject$1("Model Number missing on both", "Cannot match without model number", ["Model Number"]);
  }

  const chipA = (aAttrs.chipset || "").toLowerCase().trim();
  const chipB = (bAttrs.chipset || "").toLowerCase().trim();
  if (chipA && chipB) {
    if (chipA !== chipB) return reject$1("Chipset mismatch", chipA + " vs " + chipB, ["Chipset"]);
    matched.push("Chipset");
  }

  const ramA = normalizeRAM(aAttrs.ramFull || aAttrs.ramAmount);
  const ramB = normalizeRAM(bAttrs.ramFull || bAttrs.ramAmount);
  if (ramA.amount && ramB.amount) {
    if (ramA.amount !== ramB.amount) return reject$1("RAM mismatch", ramA.amount + "GB vs " + ramB.amount + "GB", ["RAM"]);
    matched.push("RAM");
  }

  const storageA = normalizeStorage(aAttrs.storageFull || aAttrs.storageAmount);
  const storageB = normalizeStorage(bAttrs.storageFull || bAttrs.storageAmount);
  if (storageA.amount && storageB.amount) {
    if (storageA.amount !== storageB.amount) return reject$1("Storage mismatch", storageA.amount + "GB vs " + storageB.amount + "GB", ["Storage"]);
    matched.push("Storage");
  }

  const ssA = normalizeScreenSize(aAttrs.screenSizeFull || aAttrs.screenSizeValue);
  const ssB = normalizeScreenSize(bAttrs.screenSizeFull || bAttrs.screenSizeValue);
  if (ssA.value && ssB.value) {
    if (Math.abs(ssA.value - ssB.value) > 0.3) return reject$1("Display Size mismatch", ssA.value + '" vs ' + ssB.value + '"', ["Display Size"]);
    matched.push("Display Size");
  }

  return accept(matched, "All mobile specs match", matched.join(", "));
}

// ─── Tablet ───

function matchTablet(a, b, aAttrs, bAttrs) {
  const matched = [];

  const mnA = normalizeModelNumber(aAttrs.manufacturerModel);
  const mnB = normalizeModelNumber(bAttrs.manufacturerModel);
  if (mnA && mnB) {
    if (mnA !== mnB) return reject$1("Model Number mismatch", mnA + " vs " + mnB, ["Model Number"]);
    matched.push("Model Number");
  } else if (mnA || mnB) {
    return reject$1("Model Number missing", "Only one side has model number: " + (mnA || mnB), ["Model Number"]);
  } else {
    return reject$1("Model Number missing on both", "Cannot match without model number", ["Model Number"]);
  }

  const ramA = normalizeRAM(aAttrs.ramFull || aAttrs.ramAmount);
  const ramB = normalizeRAM(bAttrs.ramFull || bAttrs.ramAmount);
  if (ramA.amount && ramB.amount) {
    if (ramA.amount !== ramB.amount) return reject$1("RAM mismatch", ramA.amount + "GB vs " + ramB.amount + "GB", ["RAM"]);
    matched.push("RAM");
  }

  const storageA = normalizeStorage(aAttrs.storageFull || aAttrs.storageAmount);
  const storageB = normalizeStorage(bAttrs.storageFull || bAttrs.storageAmount);
  if (storageA.amount && storageB.amount) {
    if (storageA.amount !== storageB.amount) return reject$1("Storage mismatch", storageA.amount + "GB vs " + storageB.amount + "GB", ["Storage"]);
    matched.push("Storage");
  }

  const ssA = normalizeScreenSize(aAttrs.screenSizeFull || aAttrs.screenSizeValue);
  const ssB = normalizeScreenSize(bAttrs.screenSizeFull || bAttrs.screenSizeValue);
  if (ssA.value && ssB.value) {
    if (Math.abs(ssA.value - ssB.value) > 0.5) return reject$1("Display Size mismatch", ssA.value + '" vs ' + ssB.value + '"', ["Display Size"]);
    matched.push("Display Size");
  }

  return accept(matched, "All tablet specs match", matched.join(", "));
}

// ─── Smartwatch ───

function matchSmartwatch(a, b, aAttrs, bAttrs) {
  const matched = [];

  const mnA = normalizeModelNumber(aAttrs.manufacturerModel);
  const mnB = normalizeModelNumber(bAttrs.manufacturerModel);
  if (mnA && mnB) {
    if (mnA !== mnB) return reject$1("Model Number mismatch", mnA + " vs " + mnB, ["Model Number"]);
    matched.push("Model Number");
  } else if (mnA || mnB) {
    return reject$1("Model Number missing", "Only one side has model number: " + (mnA || mnB), ["Model Number"]);
  } else {
    return reject$1("Model Number missing on both", "Cannot match without model number", ["Model Number"]);
  }

  return accept(matched, "All smartwatch specs match", matched.join(", "));
}

// ─── TV ───

function matchTV(a, b, aAttrs, bAttrs) {
  const matched = [];

  const mnA = normalizeModelNumber(aAttrs.manufacturerModel);
  const mnB = normalizeModelNumber(bAttrs.manufacturerModel);
  if (mnA && mnB) {
    if (mnA !== mnB) return reject$1("Model Number mismatch", mnA + " vs " + mnB, ["Model Number"]);
    matched.push("Model Number");
  } else if (mnA || mnB) {
    return reject$1("Model Number missing", "Only one side has model number: " + (mnA || mnB), ["Model Number"]);
  } else {
    return reject$1("Model Number missing on both", "Cannot match without model number", ["Model Number"]);
  }

  const ssA = normalizeScreenSize(aAttrs.screenSizeFull || aAttrs.screenSizeValue);
  const ssB = normalizeScreenSize(bAttrs.screenSizeFull || bAttrs.screenSizeValue);
  if (!ssA.value || !ssB.value) return reject$1("Display Size missing", "Could not extract from both", ["Display Size"]);
  if (Math.abs(ssA.value - ssB.value) >= 1.0) return reject$1("Display Size mismatch", ssA.value + '" vs ' + ssB.value + '"', ["Display Size"]);
  matched.push("Display Size");

  const techA = (aAttrs.displayTechnology || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const techB = (bAttrs.displayTechnology || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  if (techA && techB && techA !== techB) return reject$1("Display Technology mismatch", techA + " vs " + techB, ["Display Technology"]);
  if (techA) matched.push("Display Technology");

  const resA = (aAttrs.resolution || "").toLowerCase().trim();
  const resB = (bAttrs.resolution || "").toLowerCase().trim();
  if (resA && resB && resA !== resB) return reject$1("Resolution mismatch", resA + " vs " + resB, ["Resolution"]);
  if (resA) matched.push("Resolution");

  return accept(matched, "All TV specs match", matched.join(", "));
}

// ─── Monitor ───

function matchMonitor(a, b, aAttrs, bAttrs) {
  const matched = [];

  const mnA = normalizeModelNumber(aAttrs.manufacturerModel);
  const mnB = normalizeModelNumber(bAttrs.manufacturerModel);
  if (mnA && mnB) {
    if (mnA !== mnB) return reject$1("Model Number mismatch", mnA + " vs " + mnB, ["Model Number"]);
    matched.push("Model Number");
  } else if (mnA || mnB) {
    return reject$1("Model Number missing", "Only one side has model number: " + (mnA || mnB), ["Model Number"]);
  } else {
    return reject$1("Model Number missing on both", "Cannot match without model number", ["Model Number"]);
  }

  const ssA = normalizeScreenSize(aAttrs.screenSizeFull || aAttrs.screenSizeValue);
  const ssB = normalizeScreenSize(bAttrs.screenSizeFull || bAttrs.screenSizeValue);
  if (ssA.value && ssB.value) {
    if (Math.abs(ssA.value - ssB.value) > 0.5) return reject$1("Display Size mismatch", ssA.value + '" vs ' + ssB.value + '"', ["Display Size"]);
    matched.push("Display Size");
  }

  const resA = (aAttrs.resolution || "").toLowerCase().trim();
  const resB = (bAttrs.resolution || "").toLowerCase().trim();
  if (resA && resB && resA !== resB) return reject$1("Resolution mismatch", resA + " vs " + resB, ["Resolution"]);
  if (resA) matched.push("Resolution");

  const rrA = normalizeRefreshRate(aAttrs.refreshRate);
  const rrB = normalizeRefreshRate(bAttrs.refreshRate);
  if (rrA && rrB && rrA !== rrB) return reject$1("Refresh Rate mismatch", rrA + " vs " + rrB, ["Refresh Rate"]);
  if (rrA) matched.push("Refresh Rate");

  return accept(matched, "All monitor specs match", matched.join(", "));
}

// ─── Air Conditioner ───

function matchAirConditioner(a, b, aAttrs, bAttrs) {
  const matched = [];

  const mnA = normalizeModelNumber(aAttrs.manufacturerModel);
  const mnB = normalizeModelNumber(bAttrs.manufacturerModel);
  if (mnA && mnB) {
    if (mnA !== mnB) return reject$1("Model Number mismatch", mnA + " vs " + mnB, ["Model Number"]);
    matched.push("Model Number");
  } else if (mnA || mnB) {
    return reject$1("Model Number missing", "Only one side has model number: " + (mnA || mnB), ["Model Number"]);
  } else {
    return reject$1("Model Number missing on both", "Cannot match without model number", ["Model Number"]);
  }

  const capA = normalizeCapacity(aAttrs.capacity);
  const capB = normalizeCapacity(bAttrs.capacity);
  if (capA.amount && capB.amount) {
    if (Math.abs(capA.amount - capB.amount) > 0.5) return reject$1("Capacity mismatch", capA.amount + capA.unit + " vs " + capB.amount + capB.unit, ["Capacity"]);
    matched.push("Capacity");
  }

  return accept(matched, "All AC specs match", matched.join(", "));
}

// ─── Microwave ───

function matchMicrowave(a, b, aAttrs, bAttrs) {
  const matched = [];

  const mnA = normalizeModelNumber(aAttrs.manufacturerModel);
  const mnB = normalizeModelNumber(bAttrs.manufacturerModel);
  if (mnA && mnB) {
    if (mnA !== mnB) return reject$1("Model Number mismatch", mnA + " vs " + mnB, ["Model Number"]);
    matched.push("Model Number");
  } else if (mnA || mnB) {
    return reject$1("Model Number missing", "Only one side has model number: " + (mnA || mnB), ["Model Number"]);
  } else {
    return reject$1("Model Number missing on both", "Cannot match without model number", ["Model Number"]);
  }

  const capA = normalizeCapacity(aAttrs.capacity);
  const capB = normalizeCapacity(bAttrs.capacity);
  if (capA.amount && capB.amount) {
    if (Math.abs(capA.amount - capB.amount) > 10) return reject$1("Capacity mismatch", capA.amount + capA.unit + " vs " + capB.amount + capB.unit, ["Capacity"]);
    matched.push("Capacity");
  }

  return accept(matched, "All microwave specs match", matched.join(", "));
}

// ─── Refrigerator ───

function matchRefrigerator(a, b, aAttrs, bAttrs) {
  const matched = [];

  const mnA = normalizeModelNumber(aAttrs.manufacturerModel);
  const mnB = normalizeModelNumber(bAttrs.manufacturerModel);
  if (mnA && mnB) {
    if (mnA !== mnB) return reject$1("Model Number mismatch", mnA + " vs " + mnB, ["Model Number"]);
    matched.push("Model Number");
  } else if (mnA || mnB) {
    return reject$1("Model Number missing", "Only one side has model number: " + (mnA || mnB), ["Model Number"]);
  } else {
    return reject$1("Model Number missing on both", "Cannot match without model number", ["Model Number"]);
  }

  const doorA = (aAttrs.doorType || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const doorB = (bAttrs.doorType || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  if (doorA && doorB && doorA !== doorB) return reject$1("Door Type mismatch", doorA + " vs " + doorB, ["Door Type"]);
  if (doorA) matched.push("Door Type");

  const capA = normalizeCapacity(aAttrs.capacity);
  const capB = normalizeCapacity(bAttrs.capacity);
  if (capA.amount && capB.amount) {
    if (Math.abs(capA.amount - capB.amount) > 50) return reject$1("Capacity mismatch", capA.amount + " vs " + capB.amount, ["Capacity"]);
    matched.push("Capacity");
  }

  return accept(matched, "All refrigerator specs match", matched.join(", "));
}

// ─── Washing Machine ───

function matchWashingMachine(a, b, aAttrs, bAttrs) {
  const matched = [];

  const mnA = normalizeModelNumber(aAttrs.manufacturerModel);
  const mnB = normalizeModelNumber(bAttrs.manufacturerModel);
  if (mnA && mnB) {
    if (mnA !== mnB) return reject$1("Model Number mismatch", mnA + " vs " + mnB, ["Model Number"]);
    matched.push("Model Number");
  } else if (mnA || mnB) {
    return reject$1("Model Number missing", "Only one side has model number: " + (mnA || mnB), ["Model Number"]);
  } else {
    return reject$1("Model Number missing on both", "Cannot match without model number", ["Model Number"]);
  }

  const loadA = (aAttrs.loadingType || "").toLowerCase().trim();
  const loadB = (bAttrs.loadingType || "").toLowerCase().trim();
  if (loadA && loadB && loadA !== loadB) return reject$1("Loading Type mismatch", loadA + " vs " + loadB, ["Loading Type"]);
  if (loadA) matched.push("Loading Type");

  const capA = normalizeCapacity(aAttrs.capacity);
  const capB = normalizeCapacity(bAttrs.capacity);
  if (capA.amount && capB.amount) {
    if (Math.abs(capA.amount - capB.amount) > 1.0) return reject$1("Capacity mismatch", capA.amount + capA.unit + " vs " + capB.amount + capB.unit, ["Capacity"]);
    matched.push("Capacity");
  }

  return accept(matched, "All washing machine specs match", matched.join(", "));
}

// ─── Air Cooler ───

function matchAirCooler(a, b, aAttrs, bAttrs) {
  const matched = [];

  const mnA = normalizeModelNumber(aAttrs.manufacturerModel);
  const mnB = normalizeModelNumber(bAttrs.manufacturerModel);
  if (mnA && mnB) {
    if (mnA !== mnB) return reject$1("Model Number mismatch", mnA + " vs " + mnB, ["Model Number"]);
    matched.push("Model Number");
  } else if (mnA || mnB) {
    return reject$1("Model Number missing", "Only one side has model number: " + (mnA || mnB), ["Model Number"]);
  } else {
    return reject$1("Model Number missing on both", "Cannot match without model number", ["Model Number"]);
  }

  const capA = normalizeCapacity(aAttrs.capacity);
  const capB = normalizeCapacity(bAttrs.capacity);
  if (capA.amount && capB.amount) {
    if (Math.abs(capA.amount - capB.amount) > 10) return reject$1("Tank Capacity mismatch", capA.amount + capA.unit + " vs " + capB.amount + capB.unit, ["Tank Capacity"]);
    matched.push("Tank Capacity");
  }

  return accept(matched, "All air cooler specs match", matched.join(", "));
}

// ─── Water Purifier ───

function matchWaterPurifier(a, b, aAttrs, bAttrs) {
  const matched = [];

  const mnA = normalizeModelNumber(aAttrs.manufacturerModel);
  const mnB = normalizeModelNumber(bAttrs.manufacturerModel);
  if (mnA && mnB) {
    if (mnA !== mnB) return reject$1("Model Number mismatch", mnA + " vs " + mnB, ["Model Number"]);
    matched.push("Model Number");
  } else if (mnA || mnB) {
    return reject$1("Model Number missing", "Only one side has model number: " + (mnA || mnB), ["Model Number"]);
  } else {
    return reject$1("Model Number missing on both", "Cannot match without model number", ["Model Number"]);
  }

  return accept(matched, "All water purifier specs match", matched.join(", "));
}

// ─── Vacuum Cleaner ───

function matchVacuumCleaner(a, b, aAttrs, bAttrs) {
  const matched = [];

  const mnA = normalizeModelNumber(aAttrs.manufacturerModel);
  const mnB = normalizeModelNumber(bAttrs.manufacturerModel);
  if (mnA && mnB) {
    if (mnA !== mnB) return reject$1("Model Number mismatch", mnA + " vs " + mnB, ["Model Number"]);
    matched.push("Model Number");
  } else if (mnA || mnB) {
    return reject$1("Model Number missing", "Only one side has model number: " + (mnA || mnB), ["Model Number"]);
  } else {
    return reject$1("Model Number missing on both", "Cannot match without model number", ["Model Number"]);
  }

  return accept(matched, "All vacuum cleaner specs match", matched.join(", "));
}

// ─── Dishwasher ───

function matchDishwasher(a, b, aAttrs, bAttrs) {
  const matched = [];

  const mnA = normalizeModelNumber(aAttrs.manufacturerModel);
  const mnB = normalizeModelNumber(bAttrs.manufacturerModel);
  if (mnA && mnB) {
    if (mnA !== mnB) return reject$1("Model Number mismatch", mnA + " vs " + mnB, ["Model Number"]);
    matched.push("Model Number");
  } else if (mnA || mnB) {
    return reject$1("Model Number missing", "Only one side has model number: " + (mnA || mnB), ["Model Number"]);
  } else {
    return reject$1("Model Number missing on both", "Cannot match without model number", ["Model Number"]);
  }

  return accept(matched, "All dishwasher specs match", matched.join(", "));
}

// ─── Printer ───

function matchPrinter(a, b, aAttrs, bAttrs) {
  const matched = [];

  const mnA = normalizeModelNumber(aAttrs.manufacturerModel);
  const mnB = normalizeModelNumber(bAttrs.manufacturerModel);
  if (mnA && mnB) {
    if (mnA !== mnB) return reject$1("Model Number mismatch", mnA + " vs " + mnB, ["Model Number"]);
    matched.push("Model Number");
  } else if (mnA || mnB) {
    return reject$1("Model Number missing", "Only one side has model number: " + (mnA || mnB), ["Model Number"]);
  } else {
    return reject$1("Model Number missing on both", "Cannot match without model number", ["Model Number"]);
  }

  return accept(matched, "All printer specs match", matched.join(", "));
}

// ─── Router ───

function matchRouter(a, b, aAttrs, bAttrs) {
  const matched = [];

  const mnA = normalizeModelNumber(aAttrs.manufacturerModel);
  const mnB = normalizeModelNumber(bAttrs.manufacturerModel);
  if (mnA && mnB) {
    if (mnA !== mnB) return reject$1("Model Number mismatch", mnA + " vs " + mnB, ["Model Number"]);
    matched.push("Model Number");
  } else if (mnA || mnB) {
    return reject$1("Model Number missing", "Only one side has model number: " + (mnA || mnB), ["Model Number"]);
  } else {
    return reject$1("Model Number missing on both", "Cannot match without model number", ["Model Number"]);
  }

  const wifiA = normalizeWiFiVersion(aAttrs.wifiStandard || aAttrs.connectivity);
  const wifiB = normalizeWiFiVersion(bAttrs.wifiStandard || bAttrs.connectivity);
  if (wifiA && wifiB && wifiA !== wifiB) return reject$1("WiFi Version mismatch", wifiA + " vs " + wifiB, ["WiFi Version"]);
  if (wifiA) matched.push("WiFi Version");

  return accept(matched, "All router specs match", matched.join(", "));
}

// ─── Speaker ───

function matchSpeaker(a, b, aAttrs, bAttrs) {
  const matched = [];

  const mnA = normalizeModelNumber(aAttrs.manufacturerModel);
  const mnB = normalizeModelNumber(bAttrs.manufacturerModel);
  if (mnA && mnB) {
    if (mnA !== mnB) return reject$1("Model Number mismatch", mnA + " vs " + mnB, ["Model Number"]);
    matched.push("Model Number");
  } else if (mnA || mnB) {
    return reject$1("Model Number missing", "Only one side has model number: " + (mnA || mnB), ["Model Number"]);
  } else {
    return reject$1("Model Number missing on both", "Cannot match without model number", ["Model Number"]);
  }

  const powerA = normalizePower(aAttrs.powerFull || aAttrs.powerAmount);
  const powerB = normalizePower(bAttrs.powerFull || bAttrs.powerAmount);
  if (powerA.amount && powerB.amount) {
    if (Math.abs(powerA.amount - powerB.amount) > 20) return reject$1("Power Output mismatch", powerA.amount + "W vs " + powerB.amount + "W", ["Power Output"]);
    matched.push("Power Output");
  }

  return accept(matched, "All speaker specs match", matched.join(", "));
}

// ─── Soundbar ───

function matchSoundbar(a, b, aAttrs, bAttrs) {
  const matched = [];

  const mnA = normalizeModelNumber(aAttrs.manufacturerModel);
  const mnB = normalizeModelNumber(bAttrs.manufacturerModel);
  if (mnA && mnB) {
    if (mnA !== mnB) return reject$1("Model Number mismatch", mnA + " vs " + mnB, ["Model Number"]);
    matched.push("Model Number");
  } else if (mnA || mnB) {
    return reject$1("Model Number missing", "Only one side has model number: " + (mnA || mnB), ["Model Number"]);
  } else {
    return reject$1("Model Number missing on both", "Cannot match without model number", ["Model Number"]);
  }

  return accept(matched, "All soundbar specs match", matched.join(", "));
}

// ─── Earbuds ───

function matchEarbuds(a, b, aAttrs, bAttrs) {
  const matched = [];

  const mnA = normalizeModelNumber(aAttrs.manufacturerModel);
  const mnB = normalizeModelNumber(bAttrs.manufacturerModel);
  if (mnA && mnB) {
    if (mnA !== mnB) return reject$1("Model Number mismatch", mnA + " vs " + mnB, ["Model Number"]);
    matched.push("Model Number");
  } else if (mnA || mnB) {
    return reject$1("Model Number missing", "Only one side has model number: " + (mnA || mnB), ["Model Number"]);
  } else {
    return reject$1("Model Number missing on both", "Cannot match without model number", ["Model Number"]);
  }

  return accept(matched, "All earbuds specs match", matched.join(", "));
}

// ─── Camera ───

function matchCamera(a, b, aAttrs, bAttrs) {
  const matched = [];

  const mnA = normalizeModelNumber(aAttrs.manufacturerModel);
  const mnB = normalizeModelNumber(bAttrs.manufacturerModel);
  if (mnA && mnB) {
    if (mnA !== mnB) return reject$1("Model Number mismatch", mnA + " vs " + mnB, ["Model Number"]);
    matched.push("Model Number");
  } else if (mnA || mnB) {
    return reject$1("Model Number missing", "Only one side has model number: " + (mnA || mnB), ["Model Number"]);
  } else {
    return reject$1("Model Number missing on both", "Cannot match without model number", ["Model Number"]);
  }

  return accept(matched, "All camera specs match", matched.join(", "));
}

// ─── Headphones ───

function matchHeadphones(a, b, aAttrs, bAttrs) {
  const matched = [];

  const mnA = normalizeModelNumber(aAttrs.manufacturerModel);
  const mnB = normalizeModelNumber(bAttrs.manufacturerModel);
  if (mnA && mnB) {
    if (mnA !== mnB) return reject$1("Model Number mismatch", mnA + " vs " + mnB, ["Model Number"]);
    matched.push("Model Number");
  } else if (mnA || mnB) {
    return reject$1("Model Number missing", "Only one side has model number: " + (mnA || mnB), ["Model Number"]);
  } else {
    return reject$1("Model Number missing on both", "Cannot match without model number", ["Model Number"]);
  }

  return accept(matched, "All headphones specs match", matched.join(", "));
}

// ─── Keyboard ───

function matchKeyboard(a, b, aAttrs, bAttrs) {
  const matched = [];

  const mnA = normalizeModelNumber(aAttrs.manufacturerModel);
  const mnB = normalizeModelNumber(bAttrs.manufacturerModel);
  if (mnA && mnB) {
    if (mnA !== mnB) return reject$1("Model Number mismatch", mnA + " vs " + mnB, ["Model Number"]);
    matched.push("Model Number");
  } else if (mnA || mnB) {
    return reject$1("Model Number missing", "Only one side has model number: " + (mnA || mnB), ["Model Number"]);
  } else {
    return reject$1("Model Number missing on both", "Cannot match without model number", ["Model Number"]);
  }

  return accept(matched, "All keyboard specs match", matched.join(", "));
}

// ─── Mouse ───

function matchMouse(a, b, aAttrs, bAttrs) {
  const matched = [];

  const mnA = normalizeModelNumber(aAttrs.manufacturerModel);
  const mnB = normalizeModelNumber(bAttrs.manufacturerModel);
  if (mnA && mnB) {
    if (mnA !== mnB) return reject$1("Model Number mismatch", mnA + " vs " + mnB, ["Model Number"]);
    matched.push("Model Number");
  } else if (mnA || mnB) {
    return reject$1("Model Number missing", "Only one side has model number: " + (mnA || mnB), ["Model Number"]);
  } else {
    return reject$1("Model Number missing on both", "Cannot match without model number", ["Model Number"]);
  }

  return accept(matched, "All mouse specs match", matched.join(", "));
}

// ─── Power Bank ───

function matchPowerBank(a, b, aAttrs, bAttrs) {
  const matched = [];

  const mnA = normalizeModelNumber(aAttrs.manufacturerModel);
  const mnB = normalizeModelNumber(bAttrs.manufacturerModel);
  if (mnA && mnB) {
    if (mnA !== mnB) return reject$1("Model Number mismatch", mnA + " vs " + mnB, ["Model Number"]);
    matched.push("Model Number");
  } else if (mnA || mnB) {
    return reject$1("Model Number missing", "Only one side has model number: " + (mnA || mnB), ["Model Number"]);
  } else {
    return reject$1("Model Number missing on both", "Cannot match without model number", ["Model Number"]);
  }

  return accept(matched, "All power bank specs match", matched.join(", "));
}

// ─── Matcher dispatch ───

const CATEGORY_MATCHERS = {
  laptops: matchLaptop,
  mobile: matchMobile,
  tablet: matchTablet,
  smartWatch: matchSmartwatch,
  tv: matchTV,
  monitor: matchMonitor,
  airConditioner: matchAirConditioner,
  microwave: matchMicrowave,
  refrigerator: matchRefrigerator,
  washingMachine: matchWashingMachine,
  airCooler: matchAirCooler,
  waterPurifier: matchWaterPurifier,
  vacuumCleaner: matchVacuumCleaner,
  dishwasher: matchDishwasher,
  printer: matchPrinter,
  router: matchRouter,
  speaker: matchSpeaker,
  soundbar: matchSoundbar,
  earbuds: matchEarbuds,
  camera: matchCamera,
  headphones: matchHeadphones,
  keyboard: matchKeyboard,
  mouse: matchMouse,
  powerBank: matchPowerBank,
};

// ─── Main entry ───

export function matchPair(a, b) {
  if (!a || !b) return reject$1("Invalid pair", "One or both items are null");
  if (a.store === b.store) return reject$1("Same store", a.store + " == " + b.store);

  // P1: Category check
  if (!a.category || !b.category) return reject$1("Missing category", (a.category ? "B" : "A") + " missing");
  const catNorm = (s) => s.toLowerCase().replace(/\s+/g, "");
  const normA = catNorm(a.category);
  const normB = catNorm(b.category);
  if (normA !== normB) {
    return reject$1("P1: Category mismatch", a.category + " vs " + b.category, ["Category"]);
  }
  const category = LABEL_TO_KEY[normA] || normA;

  // P2: Product Type check
  const subtypeA = detectProductSubtype(a.title, category);
  const subtypeB = detectProductSubtype(b.title, category);
  if (subtypeA && subtypeB && subtypeA !== subtypeB) {
    return reject$1("P2: Product Type mismatch", subtypeA + " vs " + subtypeB, ["Category", "Product Type"]);
  }

  // P2.5: Variant check (Pro / Pro Max / Plus / Ultra / Mini / SE / FE / Lite etc.)
  const variantA = detectVariant(a.title, category);
  const variantB = detectVariant(b.title, category);
  if (variantA && variantB) {
    if (variantA.toLowerCase() !== variantB.toLowerCase()) {
      return reject$1("P2.5: Variant mismatch", variantA + " vs " + variantB, ["Category", "Variant"]);
    }
  } else if (variantA || variantB) {
    return reject$1("P2.5: Variant mismatch", (variantA || "none") + " vs " + (variantB || "none"), ["Category", "Variant"]);
  }

  // P3: Brand check
  if (!a.brand || !b.brand) return reject$1("P3: Missing brand", (a.brand ? "B" : "A") + " missing");
  if (a.brand.toLowerCase() !== b.brand.toLowerCase()) {
    return reject$1("P3: Brand mismatch", a.brand + " vs " + b.brand, ["Category", "Brand"]);
  }

  const aAttrs = a.normalizedAttributes || {};
  const bAttrs = b.normalizedAttributes || {};

  // P4: GTIN / UPC / EAN
  const idFields = ["gtin", "upc", "ean", "isbn"];
  for (const key of idFields) {
    const va = aAttrs[key] || a[key];
    const vb = bAttrs[key] || b[key];
    if (va && vb) {
      const na = normalizeIdentifier(va);
      const nb = normalizeIdentifier(vb);
      if (na !== nb) {
        return reject$1("P4: " + key.toUpperCase() + " mismatch", na + " vs " + nb, ["Category", "Brand", key.toUpperCase()]);
      }
      return accept(["Category", "Brand", key.toUpperCase()], "Exact " + key.toUpperCase() + " match: " + na, na);
    }
  }

  // P5: Model number check (done inside each category matcher)
  // P5.5: Color check (when both sides have color)
  const colorA = normalizeColor(aAttrs.color);
  const colorB = normalizeColor(bAttrs.color);
  if (colorA && colorB && colorA !== colorB) {
    return reject$1("P5.5: Color mismatch", colorA + " vs " + colorB, ["Category", "Color"]);
  }

  // P6: Category-specific matching
  const matcher = CATEGORY_MATCHERS[category];
  if (matcher) {
    return matcher(a, b, aAttrs, bAttrs);
  }

  return reject$1("Unknown category", category, ["Category"]);
}

export function generateCandidates(products) {
  if (products.length < 2) return [];

  const groups = {};

  for (const p of products) {
    const category = (p.category || "unknown").toLowerCase().replace(/\s+/g, "");
    const categoryKey = LABEL_TO_KEY[category] || category;
    const brand = (p.brand || "unknown").toLowerCase();
    const productType = detectProductSubtype(p.title || "", categoryKey);
    const variant = detectVariant(p.title || "", categoryKey);
    const key = categoryKey + "|" + brand + "|" + productType + "|" + variant;

    if (!groups[key]) groups[key] = [];
    groups[key].push(p);
  }

  const candidates = [];

  for (const group of Object.values(groups)) {
    if (group.length < 2) continue;
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const a = group[i];
        const b = group[j];
        if (a.store === b.store) continue;
        candidates.push({ a, b });
      }
    }
  }

  return candidates;
}
