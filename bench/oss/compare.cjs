// Opens every story of both static builds (soroe: catalog-static, Storybook: sb-static) at the
// same viewport, records whether it rendered and whether its play function passed, screenshots the
// canvas after play and pixel-diffs the two. Docs pages: rendered or not, plus visible text length.
// usage: NODE_PATH=<playwright, pixelmatch, pngjs> node compare.cjs <wc-static> <sb-static> <out-dir>
const { chromium } = require('playwright');
const { PNG } = require('pngjs');
const pixelmatch = require('pixelmatch');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const [wcDir, sbDir, outDir] = process.argv.slice(2);
const PAR = Number(process.env.PAR || 3);
const ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
const TIMEOUT = 20_000;
const VIEW = { width: 1000, height: 750 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(path.join(outDir, 'img'), { recursive: true });

const SB_HOOK = () => {
  window.__ev = [];
  let ch;
  Object.defineProperty(window, '__STORYBOOK_ADDONS_CHANNEL__', {
    configurable: true,
    get: () => ch,
    set(v) {
      ch = v;
      const emit = v.emit.bind(v);
      v.emit = (type, ...args) => {
        try {
          window.__ev.push([
            type,
            JSON.parse(
              JSON.stringify(args, (k, x) => (x instanceof Error ? { message: x.message } : x)),
            ),
          ]);
        } catch {
          window.__ev.push([type, null]);
        }
        return emit(type, ...args);
      };
    },
  });
};
const SB_FAIL = new Set([
  'storyErrored',
  'storyThrewException',
  'playFunctionThrewException',
  'storyMissing',
  'unhandledErrorsWhilePlaying',
]);
const msg = (a) => {
  const x = Array.isArray(a) ? a[0] : a;
  if (x == null) return 'error';
  if (typeof x === 'string') return x.slice(0, 300);
  return String(x.message ?? x.description ?? x.title ?? JSON.stringify(x)).slice(0, 300);
};
async function settle(page) {
  await page.evaluate(() => document.fonts.ready).catch(() => {});
  await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
  await sleep(600);
}
const empty = (page) =>
  page.evaluate(() => {
    const root = document.querySelector('#storybook-root');
    return (
      root !== null &&
      root.querySelector('*:not(style):not(script)') === null &&
      root.textContent.trim() === '' &&
      document.body.innerText.trim() === ''
    );
  });

async function sbOpen(page, port, e) {
  const docs = e.type === 'docs';
  await page.goto(
    `http://localhost:${port}/iframe.html?id=${e.id}&viewMode=${docs ? 'docs' : 'story'}`,
  );
  const end = Date.now() + TIMEOUT;
  while (Date.now() < end) {
    const ev = await page.evaluate(() => window.__ev);
    const fail = ev.find(([t]) => SB_FAIL.has(t));
    if (fail) return { status: 'failed', error: `${fail[0]}: ${msg(fail[1])}` };
    if (docs && ev.some(([t]) => t === 'docsRendered')) return { status: 'passed' };
    const fin = ev.find(([t]) => t === 'storyFinished');
    if (fin)
      return fin[1]?.[0]?.status === 'error'
        ? { status: 'failed', error: 'storyFinished: error' }
        : { status: 'passed' };
    await sleep(50);
  }
  return { status: 'failed', error: 'timeout' };
}
async function wcOpen(page, port, e) {
  if (e.type === 'docs') {
    await page.goto(`http://localhost:${port}/iframe.html?id=${e.id}&viewMode=docs`);
    try {
      await page.waitForFunction(
        () => document.querySelector('#docs-root')?.innerText?.length > 0,
        null,
        { timeout: TIMEOUT },
      );
      return { status: 'passed' };
    } catch {
      return { status: 'failed', error: 'docs did not render' };
    }
  }
  await page.goto(`http://localhost:${port}/iframe.html`);
  await page.waitForFunction(() => window.__SOROE__ !== undefined, null, { timeout: TIMEOUT });
  const r = await Promise.race([
    page.evaluate((id) => window.__SOROE__.test(id), e.id),
    sleep(TIMEOUT).then(() => ({ status: 'failed', error: 'timeout' })),
  ]);
  const step = (r.steps ?? []).find((s) => s.status === 'failed');
  return r.status === 'passed'
    ? { status: 'passed' }
    : {
        status: 'failed',
        error: String(r.error?.message ?? r.error ?? step?.label ?? r.status).slice(0, 300),
      };
}

(async () => {
  const browser = await chromium.launch(
    // PW_CHROMIUM: a Chromium of its own when the installed browsers do not match this Playwright
    process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {},
  );
  const serve = (dir, port) =>
    spawn('bun', [path.join(__dirname, 'serve.ts'), dir, String(port)], { stdio: 'ignore' });
  const P = Number(process.env.PORT_BASE || 6321);
  const srvs = [serve(wcDir, P), serve(sbDir, P + 1)];
  await sleep(800);
  const idx = (d) => JSON.parse(fs.readFileSync(path.join(d, 'index.json'), 'utf8')).entries;
  const wcIdx = idx(wcDir),
    sbIdx = idx(sbDir);
  const ids = [...new Set([...Object.keys(wcIdx), ...Object.keys(sbIdx)])]
    .filter((id) => !ONLY || ONLY.test(id))
    .sort();
  const res = [];
  let next = 0;
  const t0 = Date.now();
  const mk = async (sb) => {
    const c = await browser.newContext({
      viewport: VIEW,
      deviceScaleFactor: 1,
      reducedMotion: 'reduce',
    });
    if (sb) await c.addInitScript(SB_HOOK);
    return c;
  };
  await Promise.all(
    Array.from({ length: PAR }, async () => {
      const [cw, cs] = [await mk(false), await mk(true)];
      while (next < ids.length) {
        const id = ids[next++];
        const e = wcIdx[id] ?? sbIdx[id];
        const r = { id, type: e.type, inWc: Boolean(wcIdx[id]), inSb: Boolean(sbIdx[id]) };
        res.push(r);
        if (!(r.inWc && r.inSb)) continue;
        const pw = await cw.newPage(),
          ps = await cs.newPage();
        const errs = { wc: [], sb: [] };
        pw.on('pageerror', (x) => errs.wc.push(x.message.slice(0, 200)));
        ps.on('pageerror', (x) => errs.sb.push(x.message.slice(0, 200)));
        try {
          const [w, s] = await Promise.all([
            wcOpen(pw, P, e).catch((error) => ({
              status: 'failed',
              error: String(error.message).slice(0, 200),
            })),
            sbOpen(ps, P + 1, e).catch((error) => ({
              status: 'failed',
              error: String(error.message).slice(0, 200),
            })),
          ]);
          r.wc = w;
          r.sb = s;
          await Promise.all([settle(pw), settle(ps)]);
          if (e.type === 'story') {
            if (w.status === 'passed' && (await empty(pw)))
              r.wc = { status: 'failed', error: 'rendered nothing' };
            if (s.status === 'passed' && (await empty(ps)))
              r.sb = { status: 'failed', error: 'rendered nothing' };
            const [a, b] = await Promise.all([pw.screenshot(), ps.screenshot()]);
            const A = PNG.sync.read(a),
              B = PNG.sync.read(b),
              D = new PNG({ width: A.width, height: A.height });
            const n = pixelmatch(A.data, B.data, D.data, A.width, A.height, { threshold: 0.1 });
            r.diffPct = Math.round((n / (A.width * A.height)) * 10_000) / 100;
            if (r.diffPct > 0.5) {
              const f = path.join(outDir, 'img', id);
              fs.writeFileSync(`${f}.wc.png`, a);
              fs.writeFileSync(`${f}.sb.png`, b);
              fs.writeFileSync(`${f}.diff.png`, PNG.sync.write(D));
            }
          } else {
            const text = () => document.body.innerText.length;
            r.wcText = await pw.evaluate(text);
            r.sbText = await ps.evaluate(text);
          }
        } catch (error) {
          r.error = String(error.message).slice(0, 200);
        }
        if (errs.wc.length > 0) r.wcErrors = [...new Set(errs.wc)].slice(0, 3);
        if (errs.sb.length > 0) r.sbErrors = [...new Set(errs.sb)].slice(0, 3);
        await pw.close();
        await ps.close();
      }
      await cw.close();
      await cs.close();
    }),
  );
  await browser.close();
  srvs.forEach((s) => s.kill());
  res.sort((a, b) => a.id.localeCompare(b.id));
  const st = res.filter((r) => r.type === 'story' && r.wc && r.sb);
  const ok = (t) => st.filter((r) => r[t].status === 'passed').length;
  const sum = {
    ids: ids.length,
    onlyWc: res.filter((r) => !r.inSb).length,
    onlySb: res.filter((r) => !r.inWc).length,
    stories: st.length,
    wcPassed: ok('wc'),
    sbPassed: ok('sb'),
    bothPassed: st.filter((r) => r.wc.status === 'passed' && r.sb.status === 'passed').length,
    same: st.filter((r) => r.diffPct !== undefined && r.diffPct <= 0.5).length,
    docs: res.filter((r) => r.type === 'docs' && r.wc).length,
    docsWcOk: res.filter((r) => r.type === 'docs' && r.wc?.status === 'passed').length,
    docsSbOk: res.filter((r) => r.type === 'docs' && r.sb?.status === 'passed').length,
    seconds: Math.round((Date.now() - t0) / 1000),
  };
  fs.writeFileSync(
    path.join(outDir, 'compare.json'),
    `${JSON.stringify({ summary: sum, results: res }, null, 2)}\n`,
  );
  console.log(JSON.stringify(sum));
  for (const r of st.filter((r) => r.wc.status !== r.sb.status))
    console.log(
      `  status ${r.id}: wc=${r.wc.status} ${r.wc.error ?? ''} | sb=${r.sb.status} ${r.sb.error ?? ''}`,
    );
  for (const r of st.filter((r) => r.diffPct > 0.5)) console.log(`  diff ${r.id}: ${r.diffPct}%`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
