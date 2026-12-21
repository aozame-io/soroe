const p = await Bun.file(process.argv[2]).json();
const byId = new Map(p.nodes.map((n: any) => [n.id, n]));
const self = new Map<number, number>();
const dt = p.timeDeltas as number[];
p.samples.forEach((id: number, i: number) => self.set(id, (self.get(id) ?? 0) + (dt[i] ?? 0)));
const agg = new Map<string, number>();
let total = 0;
for (const [id, us] of self) {
  const n: any = byId.get(id);
  const k = `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.replace(/.*\/(src|node_modules)\//, '$1/')}:${n.callFrame.lineNumber}`;
  agg.set(k, (agg.get(k) ?? 0) + us);
  total += us;
}
console.log('total ms', (total / 1000).toFixed(0));
for (const [k, v] of [...agg].toSorted((a, b) => b[1] - a[1]).slice(0, 25))
  console.log((v / 1000).toFixed(1).padStart(7), k);
