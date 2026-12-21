import { parseSync } from 'oxc-parser';
const files = await Array.fromAsync(
  new Bun.Glob('stories/**/*.story.tsx').scan({ cwd: process.argv[2], absolute: true }),
);
const codes = await Promise.all(files.map((f) => Bun.file(f).text()));
for (let r = 0; r < 3; r++) {
  const t = performance.now();
  for (let k = 0; k < codes.length; k++) parseSync(files[k], codes[k]);
  console.log('oxc parseSync all', (performance.now() - t).toFixed(1));
}
const tr = new Bun.Transpiler({ loader: 'tsx' });
const t = performance.now();
for (const c of codes) tr.scan(c);
console.log('Bun scan', (performance.now() - t).toFixed(1));
