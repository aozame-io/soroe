// time the static manager: navigation -> sidebar ready -> first story painted (built output, so no dev bundling)
const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const dir = process.argv[2];
const story = process.argv[3];
const srv = http
  .createServer((req, res) => {
    let p = path.join(dir, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (p.endsWith('/')) p += 'index.html';
    fs.readFile(p, (e, b) => {
      if (e) {
        res.statusCode = 404;
        return res.end();
      }
      res.setHeader(
        'content-type',
        p.endsWith('.js')
          ? 'text/javascript'
          : p.endsWith('.css')
            ? 'text/css'
            : p.endsWith('.json')
              ? 'application/json'
              : 'text/html',
      );
      res.end(b);
    });
  })
  .listen(6390, async () => {
    const b = await chromium.launch(
      process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {},
    );
    const page = await b.newPage();
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.start');
    const t = Date.now();
    await page.goto(`http://localhost:6390/?path=/story/${story}`);
    const frame = page.frameLocator('iframe');
    await frame
      .locator('#storybook-root > *, #root > *')
      .first()
      .waitFor({ timeout: 120_000 })
      .catch(() => {});
    console.log('first story', Date.now() - t, 'ms');
    const { profile } = await cdp.send('Profiler.stop');
    const self = new Map();
    const byId = new Map(profile.nodes.map((n) => [n.id, n]));
    profile.samples.forEach((id, i) => {
      const n = byId.get(id);
      const k = `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber}`;
      self.set(k, (self.get(k) ?? 0) + (profile.timeDeltas[i] ?? 0));
    });
    for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 15))
      console.log((v / 1000).toFixed(0).padStart(6), k);
    await b.close();
    srv.close();
  });
