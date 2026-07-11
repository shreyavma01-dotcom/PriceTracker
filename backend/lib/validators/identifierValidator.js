const SPEC_PATTERNS = [
  /^\d+(\.\d+)?\s*(GB|TB|MB|KB)$/i,
  /^\d*(GB|TB)?\s*\/\s*\d+(GB|TB)?$/i,
  /^GB\s*\/\s*\d+$/i,
  /^IP\d{2}[A-Z]?$/i,
  /^(5G|4G|3G|LTE|WiFi[\s-]?\d|Bluetooth[\s-]?[\d.]+)$/i,
  /^(OLED|AMOLED|LCD|LED|QLED|Mini[\s-]?LED|Super[\s-]?AMOLED|Retina)$/i,
  /^\d+(\.\d+)?\s*(Hz|GHz|MHz|Mbps|Gbps|Kbps)$/i,
  /^\d+(\.\d+)?["\u2033]?\s*(inch|in)?$/i,
  /^\d+[kK]$/i,
  /^(FHD|UHD|QHD|HD)$/i,
  /^\d{3,4}x\d{3,4}$/i,
  /^\d+\.\d+(\.\d+)?$/,
  /^\d+%$/,
  /^\d+\s*[WVA](atts?|olts?|mps?)?$/i,
  /^\d+\s*(Years?|months?|weeks?|days?|hours?|mins?)$/i,
  /^\d+\s*(nm|core|thread|bit|cells|blades|speeds|settings)$/i,
];

export function isValidModelNumber(value) {
  if (!value || typeof value !== "string") return false;
  const v = value.trim();
  if (v.length < 3 || v.length > 60) return false;
  if (!/[A-Za-z]/.test(v)) return false;
  if (!/\d/.test(v)) return false;

  for (const pattern of SPEC_PATTERNS) {
    if (pattern.test(v)) return false;
  }
  return true;
}

export function cleanModelNumber(value) {
  if (!value || typeof value !== "string") return "";
  const cleaned = value.replace(/[\s-_]+/g, "").toUpperCase().trim();
  if (!isValidModelNumber(cleaned)) return "";
  return cleaned;
}
