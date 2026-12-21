const WC = `${process.env.WC_DIR}/src`;
const dir = process.argv[2];
const { loadConfig } = await import(`${WC}/config.ts`);
const { buildIndex } = await import(`${WC}/indexer.ts`);
const c = await loadConfig(dir, {});
const t = performance.now();
await buildIndex(c);
console.log('buildIndex', (performance.now() - t).toFixed(0));
