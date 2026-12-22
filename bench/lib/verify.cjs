// Opens every story (and docs page) of both static builds and records whether it rendered,
// whether its play function passed, and any page errors. Same check for both tools:
//   soroe: iframe.html?id=<id>  -> window.__SOROE__.test(id)
//   Storybook:   iframe.html?id=<id>  -> preview channel events (storyFinished / errors)
// usage: node verify.cjs <fixture-dir> <out.json> [wc|sb ...]
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const [fx, outFile, ...toolsArg] = process.argv.slice(2);
const tools = toolsArg.length > 0 ? toolsArg : ['wc', 'sb'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PAR = Number(process.env.VERIFY_PAR || 4);
const STORY_TIMEOUT = 15_000;

// Storybook: record what the preview emits on its channel.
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

async function sbStory(page, port, entry) {
  const docs = entry.type === 'docs';
  await page.goto(
    `http://localhost:${port}/iframe.html?id=${entry.id}&viewMode=${docs ? 'docs' : 'story'}`,
  );
  const end = Date.now() + STORY_TIMEOUT;
  while (Date.now() < end) {
    const ev = await page.evaluate(() => window.__ev);
    const fail = ev.find(([t]) => SB_FAIL.has(t));
    if (fail) return { status: 'failed', error: msg(fail[1]) };
    if (docs && ev.some(([t]) => t === 'docsRendered')) return { status: 'passed' };
    const fin = ev.find(([t]) => t === 'storyFinished');
    if (fin)
      return fin[1]?.[0]?.status === 'error'
        ? { status: 'failed', error: 'storyFinished: error' }
        : nonEmpty(page);
    await sleep(50);
  }
  return { status: 'failed', error: 'timeout' };
}
function msg(a) {
  const x = Array.isArray(a) ? a[0] : a;
  if (x == null) return 'error';
  if (typeof x === 'string') return x.slice(0, 300);
  return String(x.message ?? x.description ?? JSON.stringify(x)).slice(0, 300);
}

// A story that "passes" but shows nothing (e.g. a silently ignored template) counts as failed.
async function nonEmpty(page) {
  const empty = await page.evaluate(() => {
    const root = document.querySelector('#storybook-root');
    return (
      root !== null &&
      root.querySelector('*:not(style):not(script)') === null &&
      root.textContent.trim() === ''
    );
  });
  return empty ? { status: 'failed', error: 'rendered nothing' } : { status: 'passed' };
}

async function wcStory(page, port, entry) {
  if (entry.type === 'docs') {
    await page.goto(`http://localhost:${port}/iframe.html?id=${entry.id}&viewMode=docs`);
    try {
      await page.waitForFunction(
        () =>
          document.querySelector('.wc-docs, [data-docs], #storybook-docs')?.textContent?.length >
            0 || document.body.innerText.length > 50,
        null,
        { timeout: STORY_TIMEOUT },
      );
      return { status: 'passed' };
    } catch {
      return { status: 'failed', error: 'docs did not render' };
    }
  }
  await page.goto(`http://localhost:${port}/iframe.html`);
  const attempt = async () => {
    await page.waitForFunction(() => window.__SOROE__ !== undefined, null, {
      timeout: STORY_TIMEOUT,
    });
    return await Promise.race([
      page.evaluate((id) => window.__SOROE__.test(id), entry.id),
      sleep(STORY_TIMEOUT).then(() => ({ status: 'failed', error: 'timeout' })),
    ]);
  };
  // msw reloads a page whose worker is registered but does not control it yet: run the story after
  // that reload. Only once, so a page that keeps navigating still fails.
  const r = await attempt().catch((error) => {
    if (!String(error.message).includes('Execution context was destroyed')) throw error;
    return attempt();
  });
  const failedStep = (r.steps ?? []).find((s) => s.status === 'failed');
  return r.status === 'passed'
    ? nonEmpty(page)
    : {
        status: 'failed',
        error: String(r.error?.message ?? r.error ?? failedStep?.label ?? 'failed').slice(0, 300),
      };
}

(async () => {
  const browser = await chromium.launch(
    // PW_CHROMIUM: a Chromium of its own when the installed browsers do not match this Playwright
    process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {},
  );
  const out = {};
  for (const tool of tools) {
    const dir = path.join(fx, tool === 'wc' ? 'catalog-static' : 'sb-static');
    const port = tool === 'wc' ? 6301 : 6302;
    const srv = spawn('bun', [path.join(__dirname, 'serve.ts'), dir, String(port)], {
      stdio: 'ignore',
    });
    await sleep(600);
    const indexText = fs.readFileSync(path.join(dir, 'index.json'), 'utf8');
    // A server left over from an interrupted run keeps the port and answers with another catalog
    if ((await (await fetch(`http://localhost:${port}/index.json`)).text()) !== indexText)
      throw new Error(`port ${port} serves something other than ${dir}`);
    const index = JSON.parse(indexText);
    const entries = Object.values(index.entries);
    const results = [];
    let next = 0;
    const t0 = Date.now();
    await Promise.all(
      Array.from({ length: PAR }, async () => {
        const ctx = await browser.newContext();
        if (tool === 'sb') await ctx.addInitScript(SB_HOOK);
        let pageErrors = [];
        while (next < entries.length) {
          const entry = entries[next++];
          pageErrors = [];
          let r;
          // A fresh page per story: a leftover page can navigate back on its own later (Storybook),
          // or still be running the last story's a11y check when the next goto starts (soroe)
          const p = await ctx.newPage();
          p.on('pageerror', (e) => pageErrors.push(e.message.slice(0, 200)));
          p.on('console', (m) => {
            if (m.type() === 'error') pageErrors.push(`console: ${m.text().slice(0, 200)}`);
          });
          try {
            r = await (tool === 'wc' ? wcStory : sbStory)(p, port, entry);
          } catch (error) {
            r = { status: 'failed', error: String(error.message).slice(0, 300) };
          }
          await p.close();
          results.push({
            id: entry.id,
            type: entry.type,
            ...r,
            ...(pageErrors.length > 0 ? { pageErrors: [...new Set(pageErrors)].slice(0, 5) } : {}),
          });
        }
        await ctx.close();
      }),
    );
    srv.kill();
    results.sort((a, b) => a.id.localeCompare(b.id));
    const failed = results.filter((r) => r.status !== 'passed');
    out[tool] = {
      total: results.length,
      passed: results.length - failed.length,
      failed: failed.length,
      seconds: Math.round((Date.now() - t0) / 100) / 10,
      results,
    };
    console.log(`  verify ${tool}: ${out[tool].passed}/${out[tool].total} passed`);
    for (const f of failed) console.log(`    ✗ ${f.id}: ${f.error}`);
  }
  await browser.close();
  fs.writeFileSync(outFile, `${JSON.stringify(out, null, 2)}\n`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
