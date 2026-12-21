// usage: bun phases.ts <fixtureDir> <runs>
const t00 = performance.now();
const WC = `${process.env.WC_DIR ?? '/tmp/wc-bench-work/soroe'}/src`;
const { loadConfig } = await import(`${WC}/config.ts`);
const { buildIndex } = await import(`${WC}/indexer.ts`);
const B = await import(`${WC}/builder.ts`);
const { writeManagerEntry } = await import(`${WC}/addonEntries.ts`);
const tImport = performance.now() - t00;
const dir = process.argv[2];
const runs = Number(process.argv[3] ?? 5);
process.chdir(dir);
const rows: Record<string, number[]> = {};
const add = (k: string, v: number) => (rows[k] ??= []).push(v);
for (let i = 0; i < runs; i++) {
  let t = performance.now();
  const lap = (k: string) => {
    const n = performance.now();
    add(k, n - t);
    t = n;
  };
  const config = await loadConfig(dir, {});
  lap('loadConfig');
  const { files, index } = await buildIndex(config);
  lap('buildIndex');
  const page = await B.writePreviewHtml(config, files);
  lap('writePreviewHtml(+mdx)');
  await writeManagerEntry(config);
  lap('writeManagerEntry');
  await B.bundlePreview(config, page, 'production');
  lap('bundlePreview (Bun.build)');
  B.invalidateManager?.();
  await B.buildManager(config);
  lap('buildManager (Bun.build)');
  JSON.stringify(index);
  lap('index JSON');
}
const med = (a: number[]) => a.toSorted((x, y) => x - y)[Math.floor(a.length / 2)]!;
console.log(`module import: ${tImport.toFixed(1)} ms`);
for (const [k, v] of Object.entries(rows))
  console.log(`${k.padEnd(30)} median ${med(v).toFixed(1)} ms  first ${v[0]!.toFixed(1)}`);
