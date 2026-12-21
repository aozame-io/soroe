// Opens every Nth story in both static builds and checks it rendered without errors.
// usage: node render-check.cjs <fixture-dir> <step> <out.json>
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const [fx, stepArg, outFile] = process.argv.slice(2);
const step = Number(stepArg || 10);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const read = (p) => {
  const j = JSON.parse(fs.readFileSync(p, 'utf8'));
  return Object.values(j.entries ?? j);
};
const key = (e) => `${e.title}::${e.exportName ?? e.name}`;
const wc = new Map(
  read(`${fx}/catalog-static/index.json`)
    .filter((e) => e.type === 'story')
    .map((e) => [key(e), e.id]),
);
const pairs = read(`${fx}/sb-static/index.json`)
  .filter((e) => e.type === 'story')
  .map((e) => ({ k: key(e), sb: e.id, wc: wc.get(key(e)) }));
const idMismatch = pairs.filter((p) => p.wc && p.wc !== p.sb).map((p) => ({ sb: p.sb, wc: p.wc }));
const sample = pairs.filter((_, i) => i % step === 0);
(async () => {
  const servers = [
    ['wc', 'catalog-static', 6301],
    ['sb', 'sb-static', 6302],
  ].map(([n, d, port]) => ({
    n,
    port,
    p: spawn(
      'bun',
      [require('node:path').join(__dirname, 'serve.ts'), `${fx}/${d}`, String(port)],
      { stdio: 'ignore' },
    ),
  }));
  await sleep(1000);
  const browser = await chromium.launch(
    // PW_CHROMIUM: a Chromium of its own when the installed browsers do not match this Playwright
    process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {},
  );
  const result = {
    sampled: sample.length,
    idMismatch,
    wc: { ok: 0, fail: [] },
    sb: { ok: 0, fail: [] },
  };
  for (const s of servers) {
    const page = await browser.newPage();
    let errs = [];
    page.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
    for (const p of sample) {
      const id = s.n === 'wc' ? p.wc : p.sb;
      errs = [];
      if (!id) {
        result[s.n].fail.push({ id: p.k, err: 'missing in index' });
        continue;
      }
      await page.goto(`http://localhost:${s.port}/iframe.html?id=${id}&viewMode=story`);
      await sleep(400);
      const n = await page.evaluate(
        () =>
          document.querySelector('#storybook-root')?.querySelectorAll(':not(style):not(script)')
            .length ?? 0,
      );
      if (n > 0 && errs.length === 0) result[s.n].ok++;
      else result[s.n].fail.push({ id, elements: n, err: errs[0] });
    }
    await page.close();
  }
  await browser.close();
  for (const s of servers) s.p.kill();
  fs.writeFileSync(outFile, JSON.stringify(result, null, 2));
  console.log(
    `render check (${sample.length} sampled): wc ok ${result.wc.ok}, sb ok ${result.sb.ok}; id mismatches ${idMismatch.length}`,
  );
  for (const n of ['wc', 'sb'])
    for (const f of result[n].fail.slice(0, 8))
      console.log(`  ${n} FAIL ${f.id}: ${f.err ?? `empty root (${f.elements})`}`);
})();
