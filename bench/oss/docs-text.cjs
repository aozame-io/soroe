// Every docs page of a project, opened in the soroe build and in the Storybook build: rendered
// text length on both sides (ratio soroe / Storybook) and soroe's page errors.
// usage: node docs-text.cjs <soroe port> <storybook port> [out.tsv]   (both builds served, e.g. serve.ts)
const { chromium } = require('playwright');
const fs = require('node:fs');

const [wcPort, sbPort, out] = process.argv.slice(2);
(async () => {
  const index = await (await fetch(`http://localhost:${sbPort}/index.json`)).json();
  const ids = Object.values(index.entries)
    .filter((e) => e.type === 'docs')
    .map((e) => e.id);
  const browser = await chromium.launch(
    process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {},
  );
  const page = await browser.newPage({ viewport: { width: 1000, height: 750 } });
  let errors = [];
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('Failed to load resource'))
      errors.push(m.text().slice(0, 200));
  });
  const textOf = async (port, root, wait) => {
    await page.goto(`http://localhost:${port}/iframe.html?id=${id}&viewMode=docs`);
    await page.waitForTimeout(wait);
    return page.evaluate(
      (sel) => (document.querySelector(sel)?.innerText ?? '').replace(/\s+/g, ' ').trim().length,
      root,
    );
  };
  let id;
  const rows = ['id\tsoroe\tstorybook\tratio\tsoroe errors'];
  for (id of ids) {
    errors = [];
    const wc = await textOf(wcPort, '#docs-root', 2000);
    const wcErrors = errors.join(' | ');
    const sb = await textOf(sbPort, '#storybook-docs', 3000);
    const row = [id, wc, sb, (wc / sb).toFixed(2), wcErrors].join('\t');
    rows.push(row);
    console.log(row);
  }
  await browser.close();
  if (out) fs.writeFileSync(out, `${rows.join('\n')}\n`);
})();
