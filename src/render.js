// Refreshes the resume PDFs, link-preview images and icons from the built pages.
// Run `python3 src/build.py` first, then `node src/render.js` (needs Playwright).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };

// The link preview is the hero itself, without navigation or controls.
const OG = `*{animation:none!important;transition:none!important}.nav,.time,.cap,.skip{display:none!important}
.hero .wrap{min-height:630px!important;padding-inline:56px!important;grid-template-columns:1.12fr 1fr!important;gap:0!important}.h-t{padding-block:0!important}
.stage{height:630px!important;margin:0!important;--B:28px!important;--D:310px!important;--tk:64px!important}.tok span{display:none!important}
h1{font-size:74px!important}[lang=ar] h1{font-size:70px!important}.lead{font-size:24px!important;margin-bottom:0!important}`;

(async () => {
  const server = http.createServer((req, res) => {
    const url = req.url.split('?')[0];
    const file = path.join(ROOT, url.endsWith('/') ? url + 'index.html' : url);
    fs.readFile(file, (err, body) => {
      if (err) { res.statusCode = 404; return res.end(); }
      res.setHeader('content-type', TYPES[path.extname(file)] || 'application/octet-stream'); res.end(body);
    });
  }).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch();
  const open = async (url, width, height) => {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.goto(base + url, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    return page;
  };
  const out = (f) => path.join(ROOT, f);
  await Promise.all([
    ...[['/resume/', 'Kamel-Nabil-Resume.pdf'], ['/ar/resume/', 'Kamel-Nabil-Resume-AR.pdf']].map(async ([u, f]) =>
      (await open(u, 900, 1200)).pdf({ path: out(f), preferCSSPageSize: true, printBackground: true, tagged: true })),
    ...[['/', 'og.jpg'], ['/ar/', 'og-ar.jpg']].map(async ([u, f]) => {
      const page = await open(u, 1200, 630);
      await page.addStyleTag({ content: OG });
      await page.screenshot({ path: out(f), type: 'jpeg', quality: 88 });
    }),
    ...[[32, 'favicon-32.png'], [180, 'apple-touch-icon.png']].map(async ([s, f]) => {
      const page = await browser.newPage({ viewport: { width: s, height: s } });
      await page.setContent(`<style>*{margin:0}svg{display:block;width:${s}px;height:${s}px}</style>${fs.readFileSync(out('favicon.svg'), 'utf8')}`);
      await page.screenshot({ path: out(f), omitBackground: true });
    }),
  ]);
  await browser.close(); server.close();
})();
