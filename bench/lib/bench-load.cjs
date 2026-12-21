// Built catalog served as plain static files: requests/bytes/time until the first story is painted.
// usage: node bench-load.cjs <fixture-dir> <out.json>
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const [fx, outFile] = process.argv.slice(2);
const { story, ready } = JSON.parse(fs.readFileSync(path.join(fx, 'bench.json'), 'utf8'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch(
    // PW_CHROMIUM: a Chromium of its own when the installed browsers do not match this Playwright
    process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {},
  );
  const out = {};
  const tools = (process.env.TOOLS || 'wc sb').split(/\s+/);
  for (const [tool, dir, port] of [
    ['wc', 'catalog-static', 6201],
    ['sb', 'sb-static', 6202],
  ].filter(([t]) => tools.includes(t))) {
    const srv = spawn('bun', [path.join(__dirname, 'serve.ts'), path.join(fx, dir), String(port)], {
      stdio: 'ignore',
    });
    await sleep(600);
    const times = [];
    let requests = 0,
      bytes = 0;
    for (let i = 0; i < 3; i++) {
      const ctx = await browser.newContext(); // fresh cache each time
      const page = await ctx.newPage();
      await fetch(`http://localhost:${port}/__bench/reset`);
      const t0 = Date.now();
      await page.goto(`http://localhost:${port}/?path=/story/${story}`);
      await page
        .frameLocator('iframe')
        .first()
        .locator(ready || '#storybook-root > :not(style):not(script)')
        .first()
        .waitFor({ timeout: 60_000 });
      times.push(Date.now() - t0);
      await page.waitForLoadState('networkidle');
      await sleep(500);
      ({ requests, bytes } = await (await fetch(`http://localhost:${port}/__bench/stats`)).json());
      await ctx.close();
    }
    srv.kill();
    out[tool] = {
      first_story_ms: times.sort((a, b) => a - b)[1],
      requests,
      kb: Math.round(bytes / 1024),
    };
  }
  await browser.close();
  fs.writeFileSync(outFile, `${JSON.stringify(out, null, 2)}\n`);
  console.log(
    `  load   wc ${out.wc.kb} KB/${out.wc.requests} req${
      out.sb ? ` | sb ${out.sb.kb} KB/${out.sb.requests} req` : ''
    }`,
  );
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
