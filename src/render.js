// Refreshes the resume PDFs, link-preview images and icons from the built pages.
// Run `python3 src/build.py` first, then `node src/render.js` (needs Playwright).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };

const og = (ar) => `<!doctype html><html lang="${ar ? 'ar' : 'en'}" dir="${ar ? 'rtl' : 'ltr'}"><link rel="stylesheet" href="/assets/site.css"><style>
body{width:1200px;height:630px;min-height:0;display:grid;grid-template-columns:1fr 430px;gap:56px;padding:64px;align-items:center;overflow:hidden}
h1{font-size:${ar ? 56 : 54}px!important}.lab{font-size:${ar ? 22 : 16}px!important;margin-bottom:22px}
p.s{font-size:27px;color:var(--sub);margin-top:26px}img{width:430px;height:502px;object-fit:cover;object-position:50% 20%;border-radius:12px;border:1px solid var(--line)}</style>
<body><div><p class="lab">${ar ? 'كامل نبيل · رئيس المنتج في عوائد' : 'Kamel Nabil · Head of Product, Awaed'}</p>
<h1>${ar ? 'آخذ المنتجات من نسختها الأولى إلى نموٍّ حقيقي.' : 'I take products from first version to real growth.'}</h1>
<p class="s">${ar ? '25 منتجًا، من الاستكشاف إلى الإطلاق' : '25 products, from discovery to launch'}</p></div><img src="/assets/kamel-1000.webp"></body></html>`;

(async () => {
  const server = http.createServer((req, res) => {
    const url = req.url.split('?')[0];
    if (url === '/og-en' || url === '/og-ar') { res.setHeader('content-type', 'text/html; charset=utf-8'); return res.end(og(url === '/og-ar')); }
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
    ...[['/og-en', 'og.jpg'], ['/og-ar', 'og-ar.jpg']].map(async ([u, f]) =>
      (await open(u, 1200, 630)).screenshot({ path: out(f), type: 'jpeg', quality: 88 })),
    ...[[32, 'favicon-32.png'], [180, 'apple-touch-icon.png']].map(async ([s, f]) => {
      const page = await browser.newPage({ viewport: { width: s, height: s } });
      await page.setContent(`<style>*{margin:0}svg{display:block;width:${s}px;height:${s}px}</style>${fs.readFileSync(out('favicon.svg'), 'utf8')}`);
      await page.screenshot({ path: out(f), omitBackground: true });
    }),
  ]);
  await browser.close(); server.close();
})();
