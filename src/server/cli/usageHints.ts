/**
 * What to answer to a command or an option that does not exist. People and coding agents bring
 * names from other tools (`serve`, `--outdir`, `--watch`): the answer names the real one, so the
 * next try is right without reading the whole help.
 */

/** Commands of other tools, and what does the same here. */
export const COMMAND_HINTS: Record<string, string> = {
  start: 'The dev server is `soroe dev`.',
  serve: 'The dev server is `soroe dev`. A built catalog is served by `soroe preview`.',
  server: 'The dev server is `soroe dev`. A built catalog is served by `soroe preview`.',
  watch: '`soroe dev` rebuilds when a file changes.',
  storybook: 'The dev server is `soroe dev`, and the static build is `soroe build`.',
  sb: 'The dev server is `soroe dev`, and the static build is `soroe build`.',
  'build-storybook': 'The static build is `soroe build`.',
  export: 'The static build is `soroe build`.',
  docs: 'To read the docs of the components: `soroe tools docs list`. For a catalog with docs pages only: `soroe dev --docs`.',
  list: '`soroe index` prints the stories as JSON. `soroe tools docs list` prints the components.',
  stories:
    '`soroe index` prints the stories as JSON. `soroe tools stories --help` lists the story tools.',
  check: 'To check that the catalog builds: `soroe build --check`. `soroe test` checks it too.',
  screenshot:
    'One story: `soroe tools inspect screenshot --storyId <id>`. Every story, compared: `soroe test --visual`.',
  snapshot: 'Screenshots of every story are compared by `soroe test --visual`.',
  visual: 'Screenshots of every story are compared by `soroe test --visual`.',
  'agent-init': 'The instructions for coding agents are written by `soroe skills install`.',
  help: 'The help is `soroe --help`.',
  version: 'The version is `soroe --version`.',
};

/** Options of other tools, and what does the same here. */
export const OPTION_HINTS: Record<string, string> = {
  '--outdir': 'The output folder is `-o, --out <dir>`.',
  '--out-dir': 'The output folder is `-o, --out <dir>`.',
  '--output': 'The output folder is `-o, --out <dir>`.',
  '--dist': 'The output folder is `-o, --out <dir>`.',
  '--config': 'The folder of the config is `-c, --config-dir <dir>`.',
  '--dir': 'The project folder is `--cwd <dir>`.',
  '--root': 'The project folder is `--cwd <dir>`.',
  '--project': 'The project folder is `--cwd <dir>`.',
  '--framework': 'The renderer is `--renderer <name>`.',
  '--hostname': 'The host is `--host <host>`.',
  '--watch': 'There is no watch option: `soroe dev` rebuilds when a file changes.',
  '-w': 'There is no watch option: `soroe dev` rebuilds when a file changes.',
  '--json':
    '`soroe index` prints JSON as it is. Test results as JSON: `soroe tools test run --json`.',
  '--filter': 'The filter of `soroe test` is its first argument: `soroe test button`.',
  '--grep': 'The filter of `soroe test` is its first argument: `soroe test button`.',
  '-t': 'The filter of `soroe test` is its first argument: `soroe test button`.',
  '--update-snapshots': 'New baselines are written by `-u, --update`.',
  '--updateSnapshot': 'New baselines are written by `-u, --update`.',
  '--workers': 'The number of browser pages is `--maxWorkers <n>`.',
  '--concurrency': 'The number of browser pages is `--maxWorkers <n>`.',
  '-j': 'The number of browser pages is `--maxWorkers <n>`.',
  '--since': 'Only the stories that changes concern: `soroe test --changed [ref]`.',
  '--base': 'Only the stories that changes concern: `soroe test --changed [ref]`.',
  '--verbose': 'More output is `--debug`.',
  '--silent': 'No output is `--loglevel silent`.',
  '--static-dir': 'Static folders are `staticDirs` in the config.',
  '-s': 'Static folders are `staticDirs` in the config.',
};

/** How many edits (a letter added, dropped or replaced, or two neighbours swapped) turn `a` into `b`. */
export function editDistance(a: string, b: string): number {
  const rows: number[][] = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  const at = (i: number, j: number): number => rows[i]?.[j] ?? 0;
  // oxlint-disable-next-line no-restricted-syntax -- each row of the table is made from the two rows before it
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    rows.push(row);
    // oxlint-disable-next-line no-restricted-syntax -- as above, from the cell before it
    for (let j = 1; j <= b.length; j += 1) {
      const same = a[i - 1] === b[j - 1];
      const swapped = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1];
      row.push(
        Math.min(
          at(i - 1, j - 1) + (same ? 0 : 1),
          at(i - 1, j) + 1,
          at(i, j - 1) + 1,
          swapped ? at(i - 2, j - 2) + 1 : Infinity,
        ),
      );
    }
  }
  return at(a.length, b.length);
}

/** Letters only, so `--max-workers`, `--maxWorkers` and `--MaxWorkers` are one name. */
const plain = (name: string): string => name.toLowerCase().replaceAll(/[^a-z0-9]/gu, '');

/**
 * The known name a mistyped one most likely meant: the same letters in another spelling, or at
 * most 2 edits away (1 for a name of up to 4 letters, where 2 edits reach unrelated words).
 */
export function closest(name: string, known: readonly string[]): string | undefined {
  const wanted = plain(name);
  if (wanted === '') return undefined;
  const limit = wanted.length <= 4 ? 1 : 2;
  let best: string | undefined;
  let bestDistance = limit + 1;
  known.forEach((candidate) => {
    const distance = editDistance(wanted, plain(candidate));
    if (distance < bestDistance) {
      best = candidate;
      bestDistance = distance;
    }
  });
  return best;
}

/** The answer to `soroe <name>` when there is no such command. */
export function unknownCommand(name: string, commands: readonly string[]): string {
  const near = closest(name, commands);
  const hint =
    COMMAND_HINTS[name] ??
    (near === undefined
      ? `The commands are ${commands.join(', ')}.`
      : `Did you mean \`soroe ${near}\`?`);
  return `Unknown command '${name}'. ${hint}`;
}

/** The option that `parseArgs` refused as unknown, or undefined for its other complaints. */
export function refusedOption(error: Error): string | undefined {
  if (Reflect.get(error, 'code') !== 'ERR_PARSE_ARGS_UNKNOWN_OPTION') return undefined;
  return /^Unknown option '([^']+)'/u.exec(error.message)?.[1];
}

/** The answer to an option that does not exist. `options` are the long names, without dashes. */
export function unknownOption(option: string, options: readonly string[]): string {
  const name = option.split('=')[0] ?? option;
  const near = name.startsWith('--') ? closest(name, options) : undefined;
  const hint = OPTION_HINTS[name] ?? (near === undefined ? '' : `Did you mean \`--${near}\`?`);
  return `Unknown option '${name}'.${hint === '' ? '' : ` ${hint}`}`;
}
