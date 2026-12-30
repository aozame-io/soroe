/**
 * Which names the dev server answers to. A website can point a name of its own at this machine
 * (DNS rebinding) and would then be "the same origin" as the catalog, so:
 *
 *   Host: localhost:6006        → answered
 *   Host: 192.168.1.20:6006     → answered (an address is nobody's to point elsewhere)
 *   Host: evil.example:6006     → refused
 *   Host: localhost.evil.example → refused
 *
 * The expected answer comes from how each input is made (a name, an address, a name of this
 * machine), never from reading the name back.
 */
import { expect } from 'bun:test';

import {
  constantFrom,
  integer,
  ipV4,
  oneof,
  record,
  stringMatching,
  tuple,
  type Arbitrary,
} from 'fast-check';

import { hostRefusal } from '../../../src/shared/request/hosts';
import { oracle } from '../oracle';

type Case = { host: string; answered: boolean };

const label = stringMatching(/^[a-z][a-z0-9-]{0,10}[a-z0-9]$/u);
const port = oneof(
  constantFrom(''),
  integer({ min: 1, max: 65_535 }).map((p) => `:${String(p)}`),
);
/** Top-level names a website could own. `localhost` is not among them. */
const tld = constantFrom('example', 'com', 'dev', 'io', 'test', 'local', 'internal');

/** A name somebody else may own: one to three labels and a top-level name. */
const foreignName: Arbitrary<string> = tuple(
  oneof(
    tuple(label).map((l) => l.join('.')),
    tuple(label, label).map((l) => l.join('.')),
    // names made to look like this machine
    constantFrom('localhost', '127.0.0.1', 'localhost.localhost', 'xn--lcalhost-9za'),
  ),
  tld,
).map(([name, top]) => `${name}.${top}`);

const ownName: Arbitrary<string> = oneof(
  constantFrom('localhost', 'LocalHost', 'localhost.', '[::1]'),
  label.map((l) => `${l}.localhost`),
  tuple(
    integer({ min: 0, max: 255 }),
    integer({ min: 0, max: 255 }),
    integer({ min: 0, max: 255 }),
  ).map((n) => `127.${n.join('.')}`),
);

const cases: Arbitrary<Case> = oneof(
  record({ host: tuple(foreignName, port).map((p) => p.join('')), answered: constantFrom(false) }),
  record({ host: tuple(ownName, port).map((p) => p.join('')), answered: constantFrom(true) }),
  record({ host: tuple(ipV4(), port).map((p) => p.join('')), answered: constantFrom(true) }),
);

oracle<Case>({
  law: 'for every Host, the dev server answers this machine and addresses and refuses any other name',
  authority:
    "docs/api/main-config.md 'Security' (Storybook's `core.allowedHosts`): only localhost, addresses, the `--host` name and the listed names are answered",
  inputs: cases,
  edges: [
    { host: 'evil.example', answered: false },
    { host: 'localhost.evil.example:6006', answered: false },
    { host: '127.0.0.1.evil.example', answered: false },
    { host: 'notlocalhost', answered: false },
    { host: 'localhost', answered: true },
    { host: 'a.localhost:6006', answered: true },
    { host: '[::1]:6006', answered: true },
    { host: '0.0.0.0', answered: true },
    { host: '192.168.1.20:6006', answered: true },
  ],
  check: async ({ host, answered }) => {
    ['GET', 'POST'].forEach((method) => {
      const refused = hostRefusal(new Request('http://localhost/', { method, headers: { host } }), {
        allowed: [],
      });
      expect(refused === undefined).toBe(answered);
    });
    await Promise.resolve();
  },
});
