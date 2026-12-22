// Dev server: start -> first story painted in the browser, then save-to-screen time (HMR).
// HMR is timed inside the page: an init script (it runs again after a full reload) notes when the
// edited element first appears in the DOM, so Playwright's polling (~30 ms steps) is not in it.
// hmr_poll_ms keeps the older number (until Playwright sees it) for comparison with earlier results.
// usage: node bench-dev.cjs <fixture-dir> <wc|sb> <runs> <out.json>
// Reads bench.json in the fixture: { "story": "<id>", "hmr": { "file", "find", "insert" } }
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const [fx, tool, runsArg, outFile] = process.argv.slice(2);
const runs = Number(runsArg || 3);
const cfg = JSON.parse(fs.readFileSync(path.join(fx, 'bench.json'), 'utf8'));
const port = tool === 'wc' ? 6106 : 6107;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const hmrFile = path.join(fx, cfg.hmr.file);
const original = fs.readFileSync(hmrFile, 'utf8');
if (!original.includes(cfg.hmr.find)) throw new Error(`"${cfg.hmr.find}" not found in ${hmrFile}`);

/** Storybook's CLI: storybook 10+ ships dist/bin/dispatcher.js, 9 dist/bin/index.cjs; workspaces hoist it. */
function storybookBin() {
  for (let dir = path.resolve(fx); ; dir = path.dirname(dir)) {
    for (const bin of ['dispatcher.js', 'index.cjs']) {
      const file = path.join(dir, 'node_modules/storybook/dist/bin', bin);
      if (fs.existsSync(file)) return file;
    }
    if (dir === path.dirname(dir)) throw new Error(`no storybook CLI above ${fx}`);
  }
}

function start() {
  const env = { ...process.env, STORYBOOK_DISABLE_TELEMETRY: '1' };
  // WC_CMD (JSON array) swaps in another build of the CLI, e.g. an AOT executable
  const wcCmd = process.env.WC_CMD
    ? JSON.parse(process.env.WC_CMD)
    : ['bun', 'node_modules/soroe/src/cli.ts'];
  const [cmd, args] =
    tool === 'wc'
      ? [wcCmd[0], [...wcCmd.slice(1), 'dev', '-p', String(port)]]
      : ['node', [storybookBin(), 'dev', '-p', String(port), '--ci', '--no-open', '--quiet']];
  return spawn(cmd, args, { cwd: fx, env, stdio: 'ignore', detached: true });
}
async function untilHttp(proc) {
  const end = Date.now() + 120_000;
  while (Date.now() < end) {
    if (proc.exitCode !== null) throw new Error(`dev server exited with ${proc.exitCode}`);
    try {
      if ((await fetch(`http://localhost:${port}/`)).ok) return;
    } catch {}
    await sleep(10);
  }
  throw new Error('dev server did not answer within 120 s');
}
const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

(async () => {
  const browser = await chromium.launch(
    // PW_CHROMIUM: a Chromium of its own when the installed browsers do not match this Playwright
    process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {},
  );
  const context = await browser.newContext();
  // The iframe's first navigation keeps the window of its initial blank document (the script does
  // not run again), so the observer is attached to the current document again before each save.
  await context.addInitScript(() => {
    const seen = (globalThis.__hmrSeen ??= {});
    const observe = (root) =>
      new MutationObserver(() => {
        for (const el of root.querySelectorAll('[data-hmr]')) {
          const tag = el.getAttribute('data-hmr');
          if (!(tag in seen)) seen[tag] = performance.timeOrigin + performance.now();
        }
      }).observe(root, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['data-hmr'],
      });
    // An observer of the document does not see into shadow roots (Lit), so each gets its own.
    const { attachShadow } = Element.prototype;
    Element.prototype.attachShadow = function (init) {
      const root = attachShadow.call(this, init);
      observe(root);
      return root;
    };
    let observed;
    globalThis.__hmrAttach = () => {
      if (observed === document) return;
      observed = document;
      observe(document);
    };
    globalThis.__hmrAttach();
  });
  const samples = [];
  try {
    for (let i = 0; i < runs; i++) {
      // Cold starts: Storybook without its Vite dep-optimizer cache, soroe without its compile cache
      const caches =
        tool === 'sb'
          ? ['node_modules/.cache', 'node_modules/.vite']
          : ['node_modules/.cache/soroe'];
      for (const d of caches) fs.rmSync(path.join(fx, d), { recursive: true, force: true });
      const t0 = performance.now();
      const proc = start();
      try {
        await untilHttp(proc);
        const http = performance.now() - t0;
        const page = await context.newPage();
        await page.goto(`http://localhost:${port}/?path=/story/${cfg.story}`);
        const frame = page.frameLocator('iframe').first();
        await frame
          .locator(cfg.ready || '#storybook-root > :not(style):not(script)')
          .first()
          .waitFor({ timeout: 180_000 });
        const first = performance.now() - t0;
        const hmr = [];
        const poll = [];
        for (let k = 0; k < 3; k++) {
          await sleep(700);
          const tag = `r${i}e${k}`;
          const previewFrame = () =>
            page.frames().find((f) => f !== page.mainFrame() && f.url().includes('iframe.html')) ??
            page.mainFrame().childFrames()[0];
          await previewFrame().evaluate(() => globalThis.__hmrAttach?.());
          const t1 = performance.now();
          const wall = performance.timeOrigin + t1;
          fs.writeFileSync(
            hmrFile,
            original.replace(cfg.hmr.find, cfg.hmr.insert.replace('TAG', tag)),
          );
          await frame.locator(`[data-hmr="${tag}"]`).first().waitFor({ timeout: 60_000 });
          poll.push(performance.now() - t1);
          const at = await previewFrame().evaluate((t) => globalThis.__hmrSeen?.[t], tag);
          hmr.push(typeof at === 'number' ? at - wall : performance.now() - t1);
        }
        samples.push({
          http_ms: http,
          first_story_ms: first,
          hmr_ms: median(hmr),
          hmr_poll_ms: median(poll),
        });
        await page.close();
      } finally {
        fs.writeFileSync(hmrFile, original);
        try {
          process.kill(-proc.pid, 'SIGTERM');
        } catch {}
        await sleep(1000);
      }
    }
  } finally {
    fs.writeFileSync(hmrFile, original);
    await browser.close();
  }
  const pick = (k) => Math.round(median(samples.map((s) => s[k])));
  const out = {
    runs,
    http_ms: pick('http_ms'),
    first_story_ms: pick('first_story_ms'),
    hmr_ms: pick('hmr_ms'),
    hmr_poll_ms: pick('hmr_poll_ms'),
  };
  fs.writeFileSync(outFile, `${JSON.stringify(out, null, 2)}\n`);
  console.log(
    `  dev    ${tool}: first story ${out.first_story_ms} ms, HMR ${out.hmr_ms} ms (until Playwright sees it: ${out.hmr_poll_ms} ms)`,
  );
})().catch((error) => {
  fs.writeFileSync(hmrFile, original);
  console.error(error);
  process.exit(1);
});
