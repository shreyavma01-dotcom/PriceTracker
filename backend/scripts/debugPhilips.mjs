const res = await fetch('https://www.croma.com/philips-series-3000-wet-dry-electric-shaver-s3366-44-charging-stand-/p/322527', {
  headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
});
const html = await res.text();
const og = html.match(/<meta[^>]+property="og:image"[^>]+/i);
console.log('og:image meta:', og ? og[0] : 'NOT FOUND');

const altOg = html.match(/<meta[^>]+name="twitter:image"[^>]+content="([^"]+)"/i);
if (altOg) console.log('twitter:image:', altOg[1]);

const imgs = [...html.matchAll(/<img[^>]+src="(https:[^"]+\.(png|jpg|jpeg|webp)[^"]*)"[^>]*>/gi)];
console.log('Product images:');
imgs.forEach((m,i) => console.log(i+':', m[1].slice(0,100)));

// Also check if there's a JSON-LD with image
const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
if (ldMatch) {
  try {
    const json = JSON.parse(ldMatch[1]);
    const item = (json['@graph'] || [json]).find(i => i['@type'] === 'Product');
    if (item) console.log('JSON-LD image:', item.image);
  } catch(e) {
    console.log('JSON-LD parse error');
  }
}
