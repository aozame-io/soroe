const WC = `${process.env.WC_DIR ?? '/tmp/wc-bench-work/soroe'}/src`;
const dir = process.argv[2];
const { loadConfig } = await import(`${WC}/config.ts`);
const I = await import(`${WC}/indexer.ts`);
const config = await loadConfig(dir, {});
let t = performance.now();
const files = await Array.fromAsync(
  new Bun.Glob(process.env.G ?? config.stories[0]).scan({
    cwd: config.root,
    absolute: true,
    onlyFiles: true,
  }),
);
console.log('glob', (performance.now() - t).toFixed(1), files.length);
t = performance.now();
const codes = await Promise.all(files.map((f) => Bun.file(f).text()));
console.log(
  'read',
  (performance.now() - t).toFixed(1),
  `${(codes.reduce((s, c) => s + c.length, 0) / 1024).toFixed(0)}KB`,
);
t = performance.now();
const tr = new Bun.Transpiler({ loader: 'tsx' });
for (const c of codes) tr.scan(c);
console.log('Bun.Transpiler.scan all', (performance.now() - t).toFixed(1));
t = performance.now();
for (const c of codes) tr.scan(c);
console.log('scan again', (performance.now() - t).toFixed(1));
t = performance.now();
const { analyzeCsf } = I;
for (let k = 0; k < files.length; k++) analyzeCsf(codes[k], files[k], `x/${k}`, '');
console.log('analyzeCsf all (cold JIT)', (performance.now() - t).toFixed(1));
t = performance.now();
for (let k = 0; k < files.length; k++) analyzeCsf(codes[k], files[k], `x/${k}`, '');
console.log('analyzeCsf all (warm)', (performance.now() - t).toFixed(1));
t = performance.now();
