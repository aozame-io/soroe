const WC = process.argv[2];
const out = process.argv[3];
const dirs = process.argv.slice(4);
const { loadConfig } = await import(`${WC}/src/config/config.ts`);
const { buildIndex } = await import(`${WC}/src/indexer/indexer.ts`);
const res: Record<string, unknown> = {};
for (const d of dirs) {
  try {
    const c = await loadConfig(d, {});
    res[d] = (await buildIndex(c)).index;
  } catch (error) {
    res[d] = String(error);
  }
}
await Bun.write(out, JSON.stringify(res, null, 1));
