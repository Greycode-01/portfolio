// (contact.html is a real, hand-built page now. Do not generate it.)
// Run once after you change index.html:  node tools/make-section-pages.js
// Writes real pages (services.html, contact.html, ...) so the clean links /services, /contact ...
// always load on Vercel, even when opened directly or from another page. Each one is a copy of the homepage;
// assets/gc.js scrolls to the right section. The canonical link keeps Google pointing at the homepage.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
['our-work', 'services', 'websites', 'logos', 'brand-work', 'video-editing'].forEach(n => {
  fs.writeFileSync(path.join(root, n + '.html'), home);
  console.log('wrote ' + n + '.html');
});
