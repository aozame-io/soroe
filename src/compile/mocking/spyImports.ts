/**
 * A build reads `@soroe/soroe/test` only for the files that use more of it than spies.
 *
 * Most story files import nothing but `fn` (`args: { onClick: fn() }`), and that name came with
 * Testing Library, user-event, jest-dom and chai: 122 KB of gzip before the first story. Marking the
 * module as free of side effects does not help: Bun keeps all of it as soon as one other file uses
 * `expect`. So an import from a file that names only spies is answered with the module of the
 * spies, which `@soroe/soroe/test` re-exports: the same functions, with the same registry.
 *
 * Only the answer to the import changes, never the file's text. When the text leaves a doubt
 * (`import * as test`, `export … from`, `import()`), the whole module is read, as before.
 */
import type { BunPlugin } from 'bun';

import { ownPath } from '../../shared/ownPaths';

const TEST = '@soroe/soroe/test';
/** Storybook's names for the module; ours only in a project with the compat plugin (src/compile/compat/plugin.ts). */
const STORYBOOK_TESTS = ['storybook/test', '@storybook/test'];

/** What src/story/testing/spy.ts exports (tests/build/spyImports.test.ts compares the two). */
export const SPY_NAMES: ReadonlySet<string> = new Set([
  'clearAllMocks',
  'fn',
  'isMockFunction',
  'mocked',
  'resetAllMocks',
  'restoreAllMocks',
  'spyOn',
]);
/** Types, which leave no import behind even where `type` is not written. */
const TYPE_NAMES: ReadonlySet<string> = new Set([
  'Mock',
  'MockInstance',
  'Mocked',
  'MockedFunction',
]);

const COMMENT = /\/\*[\s\S]*?\*\/|\/\/[^\n]*/gu;
const NAME = /^(?<type>type\s+)?(?<name>[\w$]+)(?:\s+as\s+[\w$]+)?$/u;

const isSpyName = (text: string): boolean => {
  const { type, name = '' } = NAME.exec(text)?.groups ?? {};
  return type !== undefined || SPY_NAMES.has(name) || TYPE_NAMES.has(name);
};

/** True when every place in `code` that names the module `spec` imports only spies (or types) from it. */
export function importsOnlySpies(code: string, spec: string): boolean {
  const quoted = `(?:"${spec}"|'${spec}')`;
  const imports = [
    ...code.matchAll(
      new RegExp(
        String.raw`\bimport\s*(?:(?<type>type)\s*)?\{(?<list>[^{}]*)\}\s*from\s*${quoted}`,
        'gu',
      ),
    ),
  ];
  const named = [...code.matchAll(new RegExp(quoted, 'gu'))];
  return (
    imports.length > 0 &&
    imports.length === named.length &&
    imports.every(({ groups }) => {
      const names = (groups?.['list'] ?? '')
        .replaceAll(COMMENT, '')
        .split(',')
        .map((name) => name.trim())
        .filter((name) => name !== '');
      return groups?.['type'] !== undefined || names.every(isSpyName);
    })
  );
}

/** `storybookNames`: the project's `storybook/test` is ours too. */
export function spyImportsPlugin(storybookNames: boolean): BunPlugin {
  const specs = storybookNames ? [TEST, ...STORYBOOK_TESTS] : [TEST];
  return {
    name: 'soroe:spy-imports',
    setup(build) {
      build.onResolve({ filter: new RegExp(`^(?:${specs.join('|')})$`, 'u') }, async (args) => {
        const code = await Bun.file(args.importer)
          .text()
          .catch(() => '');
        return importsOnlySpies(code, args.path)
          ? { path: ownPath('#internal/story/testing/spy') }
          : undefined;
      });
    },
  };
}
