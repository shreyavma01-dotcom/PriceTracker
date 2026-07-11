import playwright from "playwright";

let _browser = null;
let _context = null;

export async function initBrowser() {
  if (!_browser) {
    _browser = await playwright.chromium.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-blink-features=AutomationControlled"],
    });
  }
  return _browser;
}

export async function getPage() {
  if (!_browser) {
    _browser = await playwright.chromium.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-blink-features=AutomationControlled"],
    });
  }
  if (!_context) {
    _context = await _browser.newContext({
      userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
      viewport: { width: 1280, height: 800 },
      locale: "en-IN",
      extraHTTPHeaders: { "Accept-Language": "en-IN,en;q=0.9" },
    });
  }
  return await _context.newPage();
}

export async function renderedHTML(url, waitSelector = "", timeout = 20000) {
  const page = await getPage();
  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout });
    if (waitSelector) {
      await page.waitForSelector(waitSelector, { timeout: 10000 }).catch(() => {});
    }
    await page.evaluate(() => document.fonts.ready);
    return await page.content();
  } finally {
    await page.close().catch(() => {});
  }
}

export async function closeBrowser() {
  if (_browser) {
    try { await _browser.close(); } catch {}
    _browser = null;
    _context = null;
  }
}

export async function takeScreenshot(url) {
  const page = await getPage();
  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 15000 }).catch(() => {});
    return await page.screenshot({ type: "png", fullPage: false });
  } catch {
    return null;
  } finally {
    await page.close().catch(() => {});
  }
}
