const HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "Accept-Language": "en-IN,en;q=0.9,hi;q=0.8",
};

import * as cheerio from 'cheerio';

const html = await fetch('https://www.flipkart.com/search?q=men+tshirt', { headers: HEADERS, signal: AbortSignal.timeout(15000) }).then(r => r.text());
const $ = cheerio.load(html);

// Check the first 3 product divs
$("div[data-id]").slice(0, 3).each((i, card) => {
  const $card = $(card);
  const html2 = $card.html()?.slice(0, 2000);
  console.log(`\n=== Product ${i} ===`);
  console.log(html2);
  
  // All images
  $card.find('img').each((j, img) => {
    console.log(`  img[${j}]: alt="${$(img).attr('alt')}", src="${$(img).attr('src')?.slice(0, 60)}", title="${$(img).attr('title')}"`);
  });
  
  // All text
  console.log('  All text:', $card.text().replace(/\s+/g, ' ').slice(0, 300));
  
  // Check for product name in any element
  const allElements = $card.find('*');
  let nameEl = null;
  allElements.each((j, el) => {
    const text = $(el).text().trim();
    if (text.length > 10 && text.length < 200 && !text.includes('₹') && el.name !== 'script' && el.name !== 'style') {
      console.log(`  Candidate name element: <${el.name}> ${text.slice(0, 80)}`);
      if (!nameEl) nameEl = text;
    }
  });
});
