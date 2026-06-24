const HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "Accept-Language": "en-IN,en;q=0.9,hi;q=0.8",
};

import * as cheerio from 'cheerio';

const queries = ['mobile phone', 'laptop', 'men tshirt', 'perfume', 'washing machine'];

for (const q of queries) {
  const url = `https://www.flipkart.com/search?q=${encodeURIComponent(q)}`;
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(12000) });
  const html = await res.text();
  const $ = cheerio.load(html);
  
  const dataIdDivs = $("div[data-id]").length;
  const linksWithP = $("a[href*='/p/']").length;
  const isCaptcha = html.includes('captcha') || html.includes('verify') || html.includes('data-track');
  
  console.log(`${q}: div[data-id]=${dataIdDivs}, /p/ links=${linksWithP}, captcha=${isCaptcha}, html=${(html.length/1000).toFixed(0)}KB`);
  
  // If data-id divs exist, try to parse
  if (dataIdDivs > 0) {
    let parsed = 0;
    $("div[data-id]").each((i, card) => {
      const $card = $(card);
      const name = $card.find("img").first().attr("alt") || "";
      const priceText = $card.text().match(/₹([\d,]+)/);
      const price = priceText ? parseFloat(priceText[1].replace(/,/g, "")) : null;
      if (name && price && name.length > 3) parsed++;
    });
    console.log(`  Parsed: ${parsed}`);
    // Show first product
    const first = $("div[data-id]").first();
    console.log(`  First name: ${first.find("img").first().attr("alt")?.slice(0, 50)}`);
    console.log(`  First price: ${first.text().match(/₹([\d,]+)/)?.[0]}`);
  }
}
