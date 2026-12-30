/**
 * The docgen of package components that a build keeps on disk (src/compile/docgen/packageCache.ts) is never
 * out of date: a build that finds a cache gives what a build without one would give.
 *
 *   edit a prop in Card.d.ts                → the new prop, not the kept one
 *   edit base.d.ts, which Card.d.ts imports → the new prop
 *   edit deep.d.ts, which base.d.ts imports → the new prop, for Chip too, which got it from memory
 *   add base.ts beside base.d.ts            → the props of base.ts, which is looked for first
 *   add index.d.mts beside index.d.ts       → the props of index.d.mts
 *   change only the version, or nothing     → the same props
 *
 * Each step is a new process as far as docgen can tell (everything it remembers is forgotten), and
 * the cache of the step before is there. The expected props are the ones the test wrote into the
 * files, by the rules above; the docgen code is not asked.
 *
 * The package is tried in node_modules and as a built package of the workspace that node_modules
 * links to. Not covered here: a `package.json` that points somewhere else (Bun's resolver remembers
 * it for the whole process, so tests/docgen/docgenPackageCache.test.ts starts a process for each build), and
 * a workspace package that exports its sources, which docgen reads as project files and never keeps.
 */
import { afterAll, afterEach, beforeEach, expect } from 'bun:test';
import { mkdir, mkdtemp, realpath, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { array, boolean, constantFrom, nat, oneof, record, type Arbitrary } from 'fast-check';

import { resetCompileCache } from '../../../src/compile/bundler/compileCache';
import { openPackageDocs } from '../../../src/compile/docgen/packageCache';
import { forgetPackages } from '../../../src/compile/docgen/packageMemos';
import { oracle } from '../oracle';

type Step =
  | { edit: 'own' | 'chip' | 'base' | 'deep'; n: number }
  | { shadow: number | null }
  | { mts: number | null }
  | { version: number }
  | { nothing: true };
/** `chipFirst`: which of the two components is read first (the other gets the shared types from memory). */
type Run = { linked: boolean; chipFirst: boolean; steps: Step[] };

/** What the files say, as the test wrote them. */
type Files = {
  own: number;
  chip: number;
  base: number;
  deep: number;
  shadow: number | null;
  mts: number | null;
  version: number;
};

const component = (name: string, prop: string, base = ''): string =>
  `export declare const ${name}: (props: { ${prop}: string }${base}) => null;\n`;
const BASE = "import type { Base } from './base';\n";

async function write(pkg: string, f: Files): Promise<void> {
  const files: Record<string, string | null> = {
    'package.json': JSON.stringify({
      name: '@acme/ui',
      version: `1.0.${f.version}`,
      main: './index.js',
    }),
    'index.js': 'export const Card = () => null;\n',
    'index.d.ts': "export { Card } from './Card';\nexport { Chip } from './Chip';\n",
    'Card.d.ts': BASE + component('Card', `own${f.own}`, ' & Base'),
    'Chip.d.ts': BASE + component('Chip', `chip${f.chip}`, ' & Base'),
    'base.d.ts': `import type { Deep } from './deep';\nexport interface Base extends Deep { base${f.base}: string }\n`,
    'deep.d.ts': `export interface Deep { deep${f.deep}: string }\n`,
    'base.ts': f.shadow === null ? null : `export interface Base { shadow${f.shadow}: string }\n`,
    'index.d.mts':
      f.mts === null ? null : component('Card', `mts${f.mts}`) + component('Chip', `mts${f.mts}`),
  };
  await Promise.all(
    Object.entries(files).map(([name, text]) =>
      text === null ? rm(join(pkg, name), { force: true }) : Bun.write(join(pkg, name), text),
    ),
  );
}

/** The props of Card and of Chip. */
function expected(f: Files): [string[], string[]] {
  if (f.mts !== null) return [[`mts${f.mts}`], [`mts${f.mts}`]];
  const shared = f.shadow === null ? [`base${f.base}`, `deep${f.deep}`] : [`shadow${f.shadow}`];
  return [[...shared, `own${f.own}`].toSorted(), [...shared, `chip${f.chip}`].toSorted()];
}

function after(f: Files, step: Step): Files {
  if ('edit' in step) return { ...f, [step.edit]: step.n };
  if ('nothing' in step) return f;
  return { ...f, ...step };
}

const dirs: string[] = [];
afterAll(() => Promise.all(dirs.map((d) => rm(d, { recursive: true, force: true }))));
// the other test files run without the cache (tests/support/noCompileCache.ts); this one turns it on,
// as on a developer's machine (a CI writes the file only when asked to)
const { CI } = process.env;
beforeEach(() => {
  delete process.env['SOROE_COMPILE_CACHE'];
  delete process.env['CI'];
});
afterEach(() => {
  process.env['SOROE_COMPILE_CACHE'] = 'off';
  if (CI !== undefined) process.env['CI'] = CI;
  resetCompileCache();
});

/** A project whose `@acme/ui` is in node_modules, or in the workspace and linked from there. */
async function project(linked: boolean): Promise<{ root: string; pkg: string }> {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'soroe-docs-cache-')));
  dirs.push(root);
  const inModules = join(root, 'node_modules/@acme/ui');
  await mkdir(join(root, 'node_modules/@acme'), { recursive: true });
  if (!linked) return { root, pkg: inModules };
  const pkg = join(root, 'packages/ui');
  await mkdir(pkg, { recursive: true });
  await symlink(pkg, inModules);
  return { root, pkg };
}

/** One build's docgen of `Card` and `Chip`, in what is a new process to docgen. */
async function propsNow(root: string, chipFirst: boolean): Promise<[string[], string[]]> {
  forgetPackages();
  resetCompileCache();
  const docs = await openPackageDocs(root);
  const props = (name: string): string[] =>
    Object.keys(docs.doc('@acme/ui', name, root)?.info.props ?? {}).toSorted();
  const chipEarly = chipFirst ? props('Chip') : undefined;
  const card = props('Card');
  const chip = chipEarly ?? props('Chip');
  await docs.save();
  return [card, chip];
}

const n = nat({ max: 3 });
const step: Arbitrary<Step> = oneof(
  record({
    edit: constantFrom('own' as const, 'chip' as const, 'base' as const, 'deep' as const),
    n,
  }),
  record({ shadow: oneof(constantFrom(null), n) }),
  record({ mts: oneof(constantFrom(null), n) }),
  record({ version: n }),
  constantFrom<Step>({ nothing: true }),
);

const START: Files = {
  own: 0,
  chip: 0,
  base: 0,
  deep: 0,
  shadow: null,
  mts: null,
  version: 0,
};

oracle<Run>({
  law: 'For every change to a package between two builds, the build with a cache gives the docgen the files now say',
  authority:
    'docs/writing-tests/in-ci.md, the compile cache: "a kept result is never out of date, whether a package was upgraded, patched or built again in the workspace"',
  inputs: record({ linked: boolean(), chipFirst: boolean(), steps: array(step, { maxLength: 6 }) }),
  edges: [
    { linked: false, chipFirst: false, steps: [{ edit: 'own', n: 1 }] },
    { linked: false, chipFirst: false, steps: [{ edit: 'base', n: 1 }] },
    { linked: false, chipFirst: false, steps: [{ edit: 'deep', n: 1 }] },
    {
      linked: false,
      chipFirst: true,
      steps: [
        { edit: 'deep', n: 1 },
        { edit: 'chip', n: 2 },
      ],
    },
    {
      linked: false,
      chipFirst: false,
      steps: [{ shadow: 1 }, { edit: 'base', n: 2 }, { shadow: null }],
    },
    { linked: false, chipFirst: true, steps: [{ shadow: 1 }, { shadow: null }] },
    { linked: false, chipFirst: false, steps: [{ mts: 1 }, { edit: 'own', n: 2 }, { mts: null }] },
    {
      linked: false,
      chipFirst: false,
      steps: [{ version: 1 }, { nothing: true }, { edit: 'own', n: 3 }],
    },
    {
      linked: true,
      chipFirst: false,
      steps: [{ edit: 'own', n: 1 }, { edit: 'deep', n: 1 }, { shadow: 2 }],
    },
    {
      linked: true,
      chipFirst: true,
      steps: [{ mts: 1 }, { edit: 'base', n: 3 }, { mts: null }, { nothing: true }],
    },
  ],
  check: async ({ linked, chipFirst, steps }) => {
    const { root, pkg } = await project(linked);
    let files = START;
    await write(pkg, files);
    expect(await propsNow(root, chipFirst)).toEqual(expected(files));
    // oxlint-disable-next-line no-restricted-syntax -- 1 つ前の手順のキャッシュを次の手順が見る
    for (const s of steps) {
      files = after(files, s);
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await write(pkg, files);
      // oxlint-disable-next-line no-await-in-loop -- 同上
      expect(await propsNow(root, chipFirst)).toEqual(expected(files));
    }
    await rm(root, { recursive: true, force: true });
  },
});
