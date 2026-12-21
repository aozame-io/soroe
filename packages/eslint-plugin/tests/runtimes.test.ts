/**
 * The plugin through each linter that can load it: ESLint (flat config), oxlint (`jsPlugins`) and
 * `bun lint`. All three must find the same problems in the same sample project.
 */
import { afterAll, describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import parser from '@typescript-eslint/parser';
import { ESLint } from 'eslint';

import { configs } from '../src/index';

const PLUGIN = resolve(import.meta.dir, '../src/index.js');
const OXLINT = (() => {
  const manifest = Bun.resolveSync('oxlint/package.json', import.meta.dir);
  return resolve(manifest, '..', 'bin', 'oxlint');
})();

const dir = mkdtempSync(join(tmpdir(), 'wc-eslint-runtimes-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const FILES: Record<string, string> = {
  'package.json': JSON.stringify({ name: 'sample', devDependencies: { 'web-catalog': '0.0.1' } }),
  'web-catalog.config.ts':
    "export default defineConfig({ addons: ['web-catalog/addons/themes', 'typo-addon'] });\n",
  'src/Button.stories.ts': [
    "import { userEvent } from 'web-catalog/test';",
    "import { Button } from './Button';",
    '',
    "export default { title: 'Examples|Button', component: Button };",
    '',
    'export const primary = {',
    "  name: 'Primary',",
    '  play: async ({ canvas }) => {',
    "    userEvent.click(canvas.getByRole('button'));",
    '    expect(1).toBe(1);',
    '  },',
    '};',
    '',
  ].join('\n'),
  'src/Empty.stories.ts':
    "import { within } from '@testing-library/dom';\nimport type { Meta } from '@storybook/react';\n",
  // not a story file: left alone
  'src/helper.ts': 'export const helper = 1;\n',
};
for (const [name, text] of Object.entries(FILES)) {
  mkdirSync(join(dir, name, '..'), { recursive: true });
  writeFileSync(join(dir, name), text);
}

/** What every linter should report, as `file:line rule`. */
const EXPECTED = [
  'src/Button.stories.ts:4 hierarchy-separator',
  'src/Button.stories.ts:6 prefer-pascal-case',
  'src/Button.stories.ts:7 no-redundant-story-name',
  'src/Button.stories.ts:9 await-interactions',
  'src/Button.stories.ts:10 await-interactions',
  'src/Button.stories.ts:10 use-storybook-expect',
  'src/Empty.stories.ts:1 default-exports',
  'src/Empty.stories.ts:1 use-storybook-testing-library',
  'src/Empty.stories.ts:2 no-renderer-packages',
  'web-catalog.config.ts:1 no-uninstalled-addons',
].toSorted();

type Found = { file: string; line: number; rule: string };
const format = (found: Found[]): string[] =>
  found
    .map(
      (f) =>
        `${f.file.replace(`${dir}/`, '')}:${f.line} ${f.rule.replaceAll(/^web-catalog[/(]|\)$/gu, '')}`,
    )
    .toSorted();

/** oxlint and `bun lint` read the same config and print the same JSON. */
function oxlintStyle(cmd: string[]): string[] {
  writeFileSync(
    join(dir, '.oxlintrc.json'),
    JSON.stringify({
      plugins: [],
      jsPlugins: [PLUGIN],
      overrides: [
        {
          files: ['**/*.stories.{ts,tsx,js,jsx,mjs,cjs}', '**/*.story.{ts,tsx,js,jsx,mjs,cjs}'],
          rules: configs['flat/recommended'][1]?.rules,
        },
        {
          files: ['web-catalog.config.{js,cjs,mjs,ts}'],
          rules: { 'web-catalog/no-uninstalled-addons': 'error' },
        },
      ],
    }),
  );
  const out = Bun.spawnSync([...cmd, '--format=json', '.'], {
    cwd: dir,
    env: { ...process.env, NO_COLOR: '1' },
  });
  const text = out.stdout.toString();
  const json = JSON.parse(text.slice(text.indexOf('{'))) as {
    diagnostics: { code?: string; filename: string; labels: { span: { line: number } }[] }[];
  };
  return format(
    json.diagnostics.flatMap((d) =>
      d.code?.startsWith('web-catalog') === true
        ? [{ file: d.filename, line: d.labels[0]?.span.line ?? 0, rule: d.code }]
        : [],
    ),
  );
}

describe('the same problems in every linter', () => {
  test('ESLint (flat/recommended)', async () => {
    const eslint = new ESLint({
      cwd: dir,
      overrideConfigFile: true,
      overrideConfig: [
        { files: ['**/*.ts'], languageOptions: { parser } },
        ...(configs['flat/recommended'] as ESLint.Options['overrideConfig'][]),
      ] as ESLint.Options['overrideConfig'],
    });
    const results = await eslint.lintFiles(['.']);
    const found = results.flatMap((r) =>
      r.messages.map((m) => ({ file: r.filePath, line: m.line, rule: m.ruleId ?? m.message })),
    );
    expect(format(found)).toEqual(EXPECTED);
  });

  test('oxlint (jsPlugins)', () => {
    expect(oxlintStyle([OXLINT])).toEqual(EXPECTED);
  });

  test('bun lint', () => {
    expect(oxlintStyle([process.execPath, 'lint', '--no-script'])).toEqual(EXPECTED);
  });
});
