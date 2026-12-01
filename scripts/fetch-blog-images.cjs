/**
 * Downloads the images used by the 12 imported blog articles from the old WordPress site
 * into public/blog/, so the new website serves them itself (they keep working after the
 * old site is switched off). Run once on a computer with internet:  npm run blog-images
 * Files that are already there are skipped, so it is safe to run again.
 */
const fs = require('fs');
const path = require('path');
const { WP_IMAGES } = require('../../Backend/src/seed/wp-posts.js');

const DIR = path.join(__dirname, '..', 'public', 'blog');

(async () => {
  if (typeof fetch !== 'function') throw new Error('Node 18 or newer is needed (node -v)');
  fs.mkdirSync(DIR, { recursive: true });
  let got = 0;
  let failed = 0;
  for (const [url, name] of WP_IMAGES) {
    const file = path.join(DIR, name);
    if (fs.existsSync(file) && fs.statSync(file).size > 0) { console.log(`  skip  ${name} (already downloaded)`); continue; }
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Aspira website migration)' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(file, buf);
      got += 1;
      console.log(`  saved ${name} (${Math.round(buf.length / 1024)} KB)`);
    } catch (e) {
      failed += 1;
      console.log(`  FAILED ${name}: ${e.message}\n         ${url}`);
    }
  }
  console.log(`\n${got} downloaded, ${failed} failed. Images are in public/blog/ – commit them with the website.`);
  if (failed) process.exitCode = 1;
})().catch((e) => { console.error(e.message); process.exit(1); });
