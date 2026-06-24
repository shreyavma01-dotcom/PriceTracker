const HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "Accept-Language": "en-IN,en;q=0.9,hi;q=0.8",
};

const html = await fetch('https://www.flipkart.com/search?q=hair+dryer', { headers: HEADERS, signal: AbortSignal.timeout(15000) }).then(r => r.text());

// Does the page have any product JSON embedded?
const scripts = html.match(/<script[^>]*>window\.__INITIAL_STATE__\s*=\s*({[\s\S]*?})<\/script>/i);
if (scripts) {
  console.log('Found __INITIAL_STATE__ script, length:', scripts[1].length);
  try {
    const data = JSON.parse(scripts[1]);
    console.log('Has products?', !!data?.products);
    console.log('Keys:', Object.keys(data).slice(0, 10));
  } catch(e) {
    console.log('Parse error:', e.message.slice(0, 100));
  }
} else {
  console.log('No __INITIAL_STATE__');
}

// Check for server-rendered product data
const productJson = html.match(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/i);
if (productJson) {
  console.log('\nJSON-LD found, length:', productJson[1].length);
  try {
    const data = JSON.parse(productJson[1]);
    if (data.itemListElement) console.log('Item count:', data.itemListElement.length);
  } catch(e) {
    console.log('Parse error');
  }
} else {
  console.log('No JSON-LD');
}

// Try to find any structured product data
const productData = html.match(/"productId":"[^"]+"/g);
console.log('\nProduct IDs in page:', productData ? productData.length : 0);

// Check if there are any actual product-containing divs
const divsWithData = html.match(/<div[^>]*data-id="[^"]+"[^>]*>/g);
console.log('Divs with data-id:', divsWithData ? divsWithData.length : 0);

// Check what the page actually renders
const bodyContent = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
if (bodyContent) {
  const body = bodyContent[1];
  // Strip scripts and styles
  const clean = body.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '');
  console.log('\nBody content length (no scripts):', clean.length);
  // Check for any product-like content
  const prices = clean.match(/₹[\d,]+/g);
  console.log('Price mentions:', prices ? prices.length : 0);
  const productNames = clean.match(/[A-Z][a-z]+ [A-Z][a-z]+ (Hair|Dryer|Blow)/g);
  console.log('Product name matches:', productNames ? productNames.length : 0);
  // Show first 500 chars of rendered body
  console.log('Body preview:', clean.slice(0, 500).replace(/\s+/g, ' '));
}
