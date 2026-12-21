// startDevServer ready, first iframe.html, then re-index time after saving a story file
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
const WC = `${process.env.WC_DIR}/src`;
const dir = process.argv[2];
process.chdir(dir);
const t0 = performance.now();
const { startDevServer } = await import(`${WC}/server.ts`);
const s = await startDevServer({ cwd: dir, port: 6398 });
const t1 = performance.now();
const r = await fetch(`${s.url}iframe.html`);
const html = await r.text();
const t2 = performance.now();
const f = `${dir}/stories/g0/Comp0.stories.tsx`;
const orig = readFileSync(f, 'utf8');
const times: number[] = [];
for (let i = 0; i < 5; i++) {
  const t = performance.now();
  const p = s.rebuild();
  appendFileSync(f, `\nexport const Extra${i} = {};\n`);
  await p;
  times.push(performance.now() - t);
}
writeFileSync(f, orig);
console.log(
  JSON.stringify({
    ready_ms: Math.round(t1 - t0),
    first_iframe_ms: Math.round(t2 - t1),
    reindex_on_save_ms: times.map(Math.round),
  }),
);
await s.close();
process.exit(0);
