const res = await fetch('https://www.croma.com/philips-series-3000-wet-dry-electric-shaver-s3366-44-charging-stand-/p/322527', {
  headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
});
const html = await res.text();

// Find all img tags and show them
const imgTags = html.match(/<img[^>]+>/gi);
console.log('Total img tags:', imgTags?.length);
if (imgTags) {
  imgTags.slice(0, 10).forEach((t, i) => {
    const src = t.match(/src="([^"]+)"/);
    const alt = t.match(/alt="([^"]+)"/);
    if (src) console.log(i + ':', src[1].slice(0, 120), alt ? 'alt:' + alt[1].slice(0, 30) : '');
  });
}

// Check all meta tags
const metaTags = html.match(/<meta[^>]+>/gi);
console.log('\nMeta tags with image:');
if (metaTags) metaTags.filter(t => /image/i.test(t)).forEach(t => console.log(t.slice(0, 200)));

// Check for script tag with product data
const scripts = html.match(/<script[^>]*>[\s\S]{0,500}image[\s\S]{0,500}<\/script>/gi);
console.log('\nScripts containing "image":', scripts?.length);
if (scripts) scripts.slice(0, 3).forEach(s => console.log(s.slice(0, 300)));
