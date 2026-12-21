// Opens every story of both static builds at the same viewport, waits until each tool says the story
// (and its play function) finished, screenshots the preview and pixel-diffs soroe vs Storybook.
// Docs pages: compares what the page shows (rendered story canvases, args-table rows, text length).
// usage: NODE_PATH=<dir with playwright, pixelmatch, pngjs> node render-diff.cjs <fixture-dir> <out-dir>
const { chromium } = require('playwright');
const { PNG } = require('pngjs');
const pixelmatch = require('pixelmatch');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const [fx, outDir] = process.argv.slice(2);
const SERVE = path.join(__dirname, '..', 'lib', 'serve.ts');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const VIEW = { width: 1000, height: 750 };
fs.mkdirSync(outDir, { recursive: true });

const SB_HOOK = () => {
  window.__ev = [];
  let ch;
  Object.defineProperty(window, '__STORYBOOK_ADDONS_CHANNEL__', {
    configurable: true,
    get: () => ch,
    set(v) {
      ch = v;
      const e = v.emit.bind(v);
      v.emit = (t, ...a) => {
        window.__ev.push(t);
        return e(t, ...a);
      };
    },
  });
};
async function settle(page) {
  // let fonts, msw responses and transitions finish the same way for both tools
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState('networkidle').catch(() => {});
  await sleep(700);
}
async function openWc(page, port, e) {
  await page.goto(
    `http://localhost:${port}/iframe.html?id=${e.id}&viewMode=${e.type === 'docs' ? 'docs' : 'story'}`,
  );
  await page.waitForFunction(() => window.__SOROE__ !== undefined, null, { timeout: 15_000 });
  // __SOROE__ is assigned after the URL's story (and its play) was selected
  await settle(page);
}
async function openSb(page, port, e) {
  await page.goto(
    `http://localhost:${port}/iframe.html?id=${e.id}&viewMode=${e.type === 'docs' ? 'docs' : 'story'}`,
  );
  const want = e.type === 'docs' ? 'docsRendered' : 'storyFinished';
  await page.waitForFunction(
    (w) =>
      window.__ev.includes(w) ||
      window.__ev.includes('storyErrored') ||
      window.__ev.includes('storyThrewException'),
    want,
    { timeout: 15_000 },
  );
  await settle(page);
}
// What a docs page shows, in tool-neutral terms
const docsFacts = () => {
  const vis = (el) => el.getBoundingClientRect().height > 0;
  const rows = [...document.querySelectorAll('table tbody tr')].filter(vis).length;
  const text = document.body.innerText;
  return {
    rows,
    textLen: text.length,
    headings: [...document.querySelectorAll('h1,h2,h3')]
      .filter(vis)
      .map((h) => h.textContent.trim())
      .slice(0, 30),
  };
};

(async () => {
  const browser = await chromium.launch(
    process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {},
  );
  const srvs = [
    spawn('bun', [SERVE, path.join(fx, 'catalog-static'), '6311'], { stdio: 'ignore' }),
    spawn('bun', [SERVE, path.join(fx, 'sb-static'), '6312'], { stdio: 'ignore' }),
  ];
  await sleep(800);
  const idx = (d) => JSON.parse(fs.readFileSync(path.join(fx, d, 'index.json'), 'utf8')).entries;
  const wcIdx = idx('catalog-static'),
    sbIdx = idx('sb-static');
  const ids = [...new Set([...Object.keys(wcIdx), ...Object.keys(sbIdx)])].sort();
  const res = [];
  const mk = async (sb) => {
    const c = await browser.newContext({
      viewport: VIEW,
      deviceScaleFactor: 1,
      reducedMotion: 'reduce',
    });
    if (sb) await c.addInitScript(SB_HOOK);
    return c;
  };
  const [cw, cs] = [await mk(false), await mk(true)];
  for (const id of ids) {
    const e = wcIdx[id] ?? sbIdx[id];
    const r = { id, type: e.type, inWc: Boolean(wcIdx[id]), inSb: Boolean(sbIdx[id]) };
    if (r.inWc && r.inSb) {
      const pw = await cw.newPage(),
        ps = await cs.newPage();
      const errs = { wc: [], sb: [] };
      pw.on('pageerror', (x) => errs.wc.push(x.message.slice(0, 160)));
      ps.on('pageerror', (x) => errs.sb.push(x.message.slice(0, 160)));
      try {
        await Promise.all([openWc(pw, 6311, e), openSb(ps, 6312, e)]);
        if (e.type === 'docs') {
          r.wc = await pw.evaluate(docsFacts);
          r.sb = await ps.evaluate(docsFacts);
        } else {
          const [a, b] = await Promise.all([pw.screenshot(), ps.screenshot()]);
          const A = PNG.sync.read(a),
            Bp = PNG.sync.read(b),
            D = new PNG({ width: A.width, height: A.height });
          const n = pixelmatch(A.data, Bp.data, D.data, A.width, A.height, { threshold: 0.1 });
          r.diffPct = Math.round((n / (A.width * A.height)) * 10_000) / 100;
          if (r.diffPct > 0.5) {
            fs.writeFileSync(path.join(outDir, `${id}.wc.png`), a);
            fs.writeFileSync(path.join(outDir, `${id}.sb.png`), b);
            fs.writeFileSync(path.join(outDir, `${id}.diff.png`), PNG.sync.write(D));
          }
          r.wcText = (await pw.evaluate(() => document.body.innerText)).length;
          r.sbText = (await ps.evaluate(() => document.body.innerText)).length;
        }
      } catch (error) {
        r.error = String(error.message).slice(0, 200);
      }
      if (errs.wc.length > 0) r.wcErrors = errs.wc;
      if (errs.sb.length > 0) r.sbErrors = errs.sb;
      await pw.close();
      await ps.close();
    }
    res.push(r);
  }
  await browser.close();
  srvs.forEach((s) => s.kill());
  fs.writeFileSync(path.join(outDir, 'render-diff.json'), `${JSON.stringify(res, null, 2)}\n`);
  const st = res.filter((r) => r.type === 'story' && r.diffPct !== undefined);
  const bad = st.filter((r) => r.diffPct > 0.5);
  console.log(
    `${path.basename(fx)}: ${ids.length} ids, only-wc ${res.filter((r) => !r.inSb).length}, only-sb ${res.filter((r) => !r.inWc).length}, stories compared ${st.length}, >0.5% px diff ${bad.length}, errors ${res.filter((r) => r.error).length}`,
  );
  for (const r of bad) console.log(`  ${r.id}: ${r.diffPct}%`);
  for (const r of res.filter((r) => r.error || r.wcErrors || r.sbErrors))
    console.log(
      `  ! ${r.id}: ${r.error ?? ''} ${JSON.stringify(r.wcErrors ?? '')} ${JSON.stringify(r.sbErrors ?? '')}`,
    );
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
