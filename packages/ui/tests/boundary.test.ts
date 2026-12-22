/** What Stylelint cannot see of the design system's rules (../docs/Rules.mdx). */
import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import { classNames } from '../../../tests/cssModules';

const src = join(import.meta.dir, '../src');
const read = async (glob: string): Promise<Map<string, string>> => {
  const files = await Array.fromAsync(new Bun.Glob(glob).scan({ cwd: src }));
  return new Map(
    await Promise.all(
      files.map(async (f) => [f, await Bun.file(join(src, f)).text()] as [string, string]),
    ),
  );
};
const code = await read('**/*.ts');
const styles = await read('**/*.module.css');

/** Without comments, which may show an example. */
const bare = (text: string): string =>
  text.replaceAll(/\/\*[\s\S]*?\*\//gu, '').replaceAll(/\/\/.*$/gmu, '');

test('imports only its own files, and keeps nothing and loads nothing', () => {
  const wrong = [...code].flatMap(([file, text]) =>
    [
      ...[...text.matchAll(/from '(?<spec>[^']+)'/gu)]
        .map((m) => m.groups?.['spec'] ?? '')
        .filter((spec) => !/^\.\/[\w.]+$/u.test(spec)),
      ...(bare(text).match(/\b(?:localStorage|sessionStorage|fetch)\b/gu) ?? []),
    ].map((found) => `${file}: ${found}`),
  );
  expect(wrong).toEqual([]);
});

test('has no dependencies', async () => {
  const pkg: unknown = await Bun.file(join(src, '../package.json')).json();
  expect(pkg).toHaveProperty('private', true);
  expect(pkg).not.toHaveProperty('dependencies');
});

test('sets no colors or sizes from TypeScript', () => {
  const wrong = [...code].filter(([, text]) =>
    /#[\da-f]{3,8}\b|\brgba?\(|\bstyle\b\s*[:.]|\d(?:px|rem)\b/iu.test(bare(text)),
  );
  expect(wrong.map(([file]) => file)).toEqual([]);
});

describe('classes', () => {
  test.each([...styles])('%s: every class is used, and every used class exists', (file, css) => {
    const users = [...code.values()].filter((text) => text.includes(`from './${file}'`));
    expect(users.length).toBeGreaterThan(0);
    const text = users.join('\n');
    const literal = new Set(
      [...text.matchAll(/\bs\['(?<name>[^']+)'\]/gu)].map((m) => m.groups?.['name'] ?? ''),
    );
    // s[`is-${tone}`]: any class that starts like it
    const prefixes = [...text.matchAll(/\bs\[`(?<head>[^$`]+)\$\{/gu)].map(
      (m) => m.groups?.['head'] ?? '',
    );
    const defined = classNames(css);
    expect([...literal].filter((name) => !defined.has(name))).toEqual([]);
    expect(
      [...defined].filter((n) => !literal.has(n) && !prefixes.some((p) => n.startsWith(p))),
    ).toEqual([]);
  });
});
