const HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "Accept-Language": "en-IN,en;q=0.9,hi;q=0.8",
};

async function testAmazon() {
  const url = 'https://www.amazon.in/s?k=hair+dryer';
  console.log('Fetching:', url);
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(15000) });
  console.log('Status:', res.status);
  const html = await res.text();
  console.log('HTML length:', html.length);
  
  // Check if we got a captcha or blocked page
  if (html.includes('captcha') || html.includes('CAPTCHA')) console.log('BLOCKED: captcha detected');
  if (html.includes('robot') || html.includes('Robot Checks')) console.log('BLOCKED: robot check');
  if (html.includes('api-services')) console.log('Has api-services (likely blocked)');
  
  // Check for product containers
  const hasResults = html.includes('data-component-type="s-search-result"');
  console.log('Has s-search-result divs:', hasResults);
  
  // Check for any product listings
  const hasAsin = html.match(/data-asin="B0/g);
  console.log('ASINs found:', hasAsin ? hasAsin.length : 0);
  
  // Save a snippet for inspection
  console.log('First 2000 chars:', html.slice(0, 2000));
}

async function testFlipkart() {
  const url = 'https://www.flipkart.com/search?q=hair+dryer';
  console.log('\nFetching:', url);
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(15000) });
  console.log('Status:', res.status);
  const html = await res.text();
  console.log('HTML length:', html.length);
  
  // Check if blocked
  if (html.includes('captcha')) console.log('BLOCKED: captcha');
  if (html.includes('verify')) console.log('May be blocked: verify page');
  
  // Check for product links
  const productLinks = html.match(/\/p\/[a-z0-9]+/gi);
  console.log('Product links found:', productLinks ? productLinks.length : 0);
  
  console.log('First 1500 chars:', html.slice(0, 1500));
}

await testAmazon();
await testFlipkart();
