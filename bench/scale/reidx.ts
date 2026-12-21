const WC = `${process.env.WC_DIR}/src`;
const dir = process.argv[2];
const { loadConfig } = await import(`${WC}/config.ts`);
const { buildIndex } = await import(`${WC}/indexer.ts`);
const c = await loadConfig(dir, {});
const first = await buildIndex(c);
let t = performance.now();
for (let i = 0; i < 5; i++) {
  const r = await buildIndex(c);
  JSON.stringify(r.index);
}
console.log('warm buildIndex+stringify avg', ((performance.now() - t) / 5).toFixed(0));
t = performance.now();
for (let i = 0; i < 5; i++) await buildIndex(c, first.files);
console.log('with known files avg', ((performance.now() - t) / 5).toFixed(0));
