// Opens the same MDX docs pages in the static build made with each compiler and compares what
// the browser shows (rendered text + element count of the docs root). Run after build.ts.
//   node verify.cjs <project dir with out-<engine>/> <engine...>  → JSON on stdout
const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const [dir, ...engines] = process.argv.slice(2);
const IDS = [
  'components-button--guide-0',
  'components-button--guide-57',
  'components-button--guide-199',
  'components-button--docs',
  'guides-status-badges--docs',
];
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
};

function serve(root) {
  const server = http.createServer((req, res) => {
    const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    fs.readFile(
      fs.existsSync(file) && fs.statSync(file).isDirectory() ? path.join(file, 'index.html') : file,
      (err, buf) => {
        if (err) return res.writeHead(404).end();
        res
          .writeHead(200, {
            'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream',
          })
          .end(buf);
      },
    );
  });
  return new Promise((r) => server.listen(0, () => r(server)));
}

(async () => {
  const browser = await chromium.launch(
    process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {},
  );
  const out = {};
  for (const e of engines) {
    const server = await serve(path.join(dir, `out-${e}`));
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (err) => errors.push(String(err)));
    out[e] = { errors };
    for (const id of IDS) {
      await page.goto(
        `http://localhost:${server.address().port}/iframe.html?id=${id}&viewMode=docs`,
      );
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(300);
      out[e][id] = await page.evaluate(() => {
        const root =
          document.querySelector('#soroe-docs, [data-docs-root], #docs-root') ?? document.body;
        return {
          elements: root.querySelectorAll('*').length,
          text: root.innerText.replaceAll(/\s+/g, ' ').trim(),
        };
      });
    }
    await page.close();
    server.close();
  }
  await browser.close();
  const [base, ...rest] = engines;
  const summary = {};
  for (const e of rest)
    summary[e] = IDS.filter((id) => JSON.stringify(out[e][id]) !== JSON.stringify(out[base][id]));
  console.log(
    JSON.stringify(
      {
        differ_from_js: summary,
        errors: Object.fromEntries(engines.map((e) => [e, out[e].errors])),
        sample: Object.fromEntries(
          engines.map((e) => [
            e,
            {
              ...out[e]['components-button--guide-57'],
              text: out[e]['components-button--guide-57'].text.slice(0, 300),
            },
          ]),
        ),
      },
      null,
      2,
    ),
  );
})();
