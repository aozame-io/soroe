/** Laws about which version may be released next, for any versions already on npm. */
import { describe, expect } from 'bun:test';

import { constantFrom, integer, option, record } from 'fast-check';

import { allowedNext, distTag } from '../../../scripts/release/releaseVersion';
import { oracle } from '../oracle';

const STAGES = ['alpha', 'beta', 'rc'] as const;

/** What is on npm: 0.0.1 to 0.0.`patch`, and maybe 0.1.0 up to its `stage`.`n`. */
type OnNpm = { patch: number; next: { stage: number; n: number } | null };

const versionsOf = ({ patch, next }: OnNpm): string[] => [
  ...Array.from({ length: patch }, (_, i) => `0.0.${String(i + 1)}`),
  ...(next === null
    ? []
    : Array.from(
        { length: next.n },
        (_, i) => `0.1.0-${STAGES[next.stage] ?? ''}.${String(i + 1)}`,
      )),
];

/** The versions docs/RELEASE.md lists as the next ones, written out by hand. */
const listed = ({ patch, next }: OnNpm): string[] => {
  const stable = `0.0.${String(patch + 1)}`;
  if (next === null)
    return [stable, ...STAGES.flatMap((s) => [`${stable}-${s}.1`, `0.1.0-${s}.1`])];
  return [
    stable,
    `0.1.0-${STAGES[next.stage] ?? ''}.${String(next.n + 1)}`,
    ...STAGES.slice(next.stage + 1).map((s) => `0.1.0-${s}.1`),
  ];
};

const onNpm = record({
  patch: integer({ min: 1, max: 5 }),
  next: option(record({ stage: integer({ min: 0, max: 2 }), n: integer({ min: 1, max: 12 }) })),
});
const small = integer({ min: 0, max: 13 });
const asked = record({
  core: constantFrom('0.0', '0.1', '0.2', '1.0'),
  patch: integer({ min: 0, max: 7 }),
  stage: constantFrom('', ...STAGES),
  n: small,
}).map(
  ({ core, patch, stage, n }) =>
    `${core}.${String(patch)}${stage === '' ? '' : `-${stage}.${String(n)}`}`,
);

describe('releases', () => {
  oracle({
    law: 'For any versions on npm before 0.1.0, exactly the versions listed in RELEASE.md may come next',
    authority: 'docs/RELEASE.md, 「版の数字が飛んだり戻ったりしても落ちる」',
    inputs: record({ state: onNpm, ask: asked }),
    edges: [
      { state: { patch: 2, next: { stage: 0, n: 3 } }, ask: '0.0.3' },
      { state: { patch: 3, next: { stage: 0, n: 3 } }, ask: '0.1.0-alpha.4' },
      { state: { patch: 2, next: { stage: 0, n: 3 } }, ask: '0.0.3-alpha.1' },
      { state: { patch: 2, next: { stage: 0, n: 9 } }, ask: '0.1.0-alpha.10' },
      { state: { patch: 2, next: { stage: 2, n: 1 } }, ask: '0.1.0' },
    ],
    check: async ({ state, ask }) => {
      const versions = versionsOf(state);
      const next = listed(state);
      expect(allowedNext(versions, ask, false)).toBe(next.includes(ask));
      next.forEach((version) => {
        expect(allowedNext(versions, version, false)).toBe(true);
      });
    },
  });

  oracle({
    law: 'For any order of allowed releases, no dist-tag ever goes back to an older version',
    authority: 'docs/RELEASE.md, 「dist-tag が古い版に戻らないようにするため」',
    inputs: record({ state: onNpm, ask: asked }),
    edges: [
      { state: { patch: 2, next: { stage: 0, n: 3 } }, ask: '0.0.3-alpha.1' },
      { state: { patch: 2, next: { stage: 0, n: 3 } }, ask: '0.0.3' },
    ],
    check: async ({ state, ask }) => {
      const versions = versionsOf(state);
      if (!allowedNext(versions, ask, false)) return;
      versions.forEach((version) => {
        if (distTag(version) === distTag(ask)) expect(Bun.semver.order(ask, version)).toBe(1);
      });
    },
  });
});
