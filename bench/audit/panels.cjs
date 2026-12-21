// Opens one story in each tool's manager UI and records what the Controls / Interactions / Accessibility
// panels show (row and item counts + screenshots), plus the docs page in the manager.
// usage: node panels.cjs <fixture-dir> <story-id> <out-dir>
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const [fx, id, outDir] = process.argv.slice(2);
const SERVE = path.join(__dirname, '..', 'lib', 'serve.ts');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(outDir, { recursive: true });
(async () => {
  const b = await chromium.launch(
    process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {},
  );
  const out = {};
  for (const [tool, dir, port] of [
    ['wc', 'catalog-static', 6331],
    ['sb', 'sb-static', 6332],
  ]) {
    const s = spawn('bun', [SERVE, path.join(fx, dir), String(port)], { stdio: 'ignore' });
    await sleep(700);
    const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
    await p.goto(`http://localhost:${port}/index.html?path=/story/${id}`);
    await sleep(4000);
    out[tool] = {};
    for (const tab of ['Controls', 'Interactions', 'Accessibility']) {
      const t = p.getByRole('tab', { name: new RegExp(`^${tab}`) }).first();
      if (!(await t.count())) {
        out[tool][tab] = 'no tab';
        continue;
      }
      await t.click();
      await sleep(1500);
      out[tool][tab] = (await t.textContent()).trim();
      await p.screenshot({ path: path.join(outDir, `${tool}-${tab}.png`) });
    }
    await p.close();
    s.kill();
  }
  await b.close();
  fs.writeFileSync(path.join(outDir, 'panels.json'), JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out));
})();
