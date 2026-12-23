const { runTests } = await import(`${process.env.WC_DIR}/src/runner/runner.ts`);
const dir = process.argv[2];
const w = Number(process.argv[3]);
const origLog = console.log;
console.log = () => {};
const t = performance.now();
const r = await runTests({ cwd: dir, maxWorkers: w });
console.log = origLog;
console.log(
  `workers ${w}: ${Math.round(performance.now() - t)} ms, passed ${r.passed} failed ${r.failed}`,
);
process.exit(0);
