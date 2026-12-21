const p = await Bun.file(process.argv[2]!).json();
const byId = new Map<number, any>(p.nodes.map((n: any) => [n.id, n]));
const parent = new Map<number, number>();
for (const n of p.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
const dt = p.timeDeltas as number[];
const incl = new Map<string, number>();
const selfF = new Map<string, number>();
const key = (n: any) =>
  `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.replace(/.*\/(src|node_modules)\//, '$1/')}:${n.callFrame.lineNumber}`;
const file = (n: any) => n.callFrame.url.replace(/.*\/(src|node_modules)\//, '$1/') || '(native)';
p.samples.forEach((id: number, i: number) => {
  const us = dt[i] ?? 0;
  const seen = new Set<string>();
  let cur: number | undefined = id;
  let first = true;
  while (cur !== undefined) {
    const n = byId.get(cur);
    const k = key(n);
    if (first) {
      selfF.set(file(n), (selfF.get(file(n)) ?? 0) + us);
      first = false;
    }
    if (!seen.has(k)) {
      seen.add(k);
      incl.set(k, (incl.get(k) ?? 0) + us);
    }
    cur = parent.get(cur);
  }
});
console.log('--- inclusive (src/ only)');
for (const [k, v] of [...incl]
  .filter(([k]) => / src\//.test(k))
  .sort((a, b) => b[1] - a[1])
  .slice(0, 25))
  console.log((v / 1000).toFixed(0).padStart(6), k);
console.log('--- self by file');
for (const [k, v] of [...selfF].sort((a, b) => b[1] - a[1]).slice(0, 12))
  console.log((v / 1000).toFixed(0).padStart(6), k);
