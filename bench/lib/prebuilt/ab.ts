// Interleaved A/B of `--version` and `build` in two installed projects (ts package vs js package),
// so drift on the machine hits both equally. usage: bun ab.ts <ts-project> <js-project> [runs]
// ci.sh leaves them at $WORK/ci-ts/project-bun and $WORK/ci-js/project-bun.
const [a, b, n] = [process.argv[2], process.argv[3], Number(process.argv[4] ?? 20)];
const res: Record<string, Record<string, number[]>> = { ts: {}, js: {} };
for (let i = 0; i < n; i++)
  for (const [k, dir] of [
    ['ts', a],
    ['js', b],
  ] as const)
    for (const cmd of ['--version', 'build']) {
      if (cmd === 'build') Bun.spawnSync(['rm', '-rf', `${dir}/catalog-static`]);
      const t = performance.now();
      const p = Bun.spawnSync(['bun', 'node_modules/.bin/soroe', cmd], { cwd: dir });
      const ms = performance.now() - t;
      if (p.exitCode) throw new Error(p.stderr.toString());
      (res[k][cmd] ??= []).push(ms);
    }
const med = (x: number[]) => [...x].sort((p, q) => p - q)[x.length >> 1].toFixed(0);
for (const k of ['ts', 'js'])
  console.log(
    k,
    Object.entries(res[k])
      .map(([c, x]) => `${c} ${med(x)} ms`)
      .join(' | '),
  );
