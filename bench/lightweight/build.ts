/**
 * Static build time, cold: the output folder and the bundler caches are removed before every run.
 * Tools take turns inside each round, so a slow moment of the machine hits all of them alike.
 * One warm-up round (OS file cache) is run first and not counted.
 *
 * usage: bun build.ts <work-dir> <rounds> <out.json> [tool...]
 */
import { rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { du, median, pickTools, run } from './common';

const [workArg, roundsArg, outFile, ...names] = process.argv.slice(2);
if (workArg === undefined || roundsArg === undefined || outFile === undefined) {
  throw new Error('usage: bun build.ts <work-dir> <rounds> <out.json> [tool...]');
}
const tools = pickTools(names);
const rounds = Number(roundsArg);
const samples = new Map<string, number[]>(tools.map((t) => [t.name, []]));

for (let round = 0; round <= rounds; round += 1) {
  for (const tool of tools) {
    const root = path.join(workArg, tool.name);
    for (const c of tool.caches) rmSync(path.join(root, c), { recursive: true, force: true });
    const ms = run(tool.build.cmd, root);
    if (round > 0) samples.get(tool.name)?.push(ms);
    console.log(
      `  build ${round === 0 ? 'warm-up' : `round ${String(round)}`} ${tool.name}: ${(ms / 1000).toFixed(2)} s`,
    );
  }
}

const result = Object.fromEntries(
  tools.map((tool) => {
    const ms = samples.get(tool.name) ?? [];
    const out = path.join(workArg, tool.name, tool.build.out);
    return [
      tool.name,
      {
        median_ms: Math.round(median(ms)),
        min_ms: Math.round(Math.min(...ms)),
        samples_ms: ms.map(Math.round),
        output_bytes: du(out),
      },
    ];
  }),
);
writeFileSync(outFile, `${JSON.stringify(result, null, 2)}\n`);
