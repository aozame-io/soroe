/** The rich text editor as the package that npm gets: on its own path, with its engine apart from the rest. */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { installUi, PACK_TIME } from '../../../tests/packedUi';
import { packMarkdown } from '../pack';

const FRAMEWORKS = ['react', 'preact', 'hono'] as const;
type Framework = (typeof FRAMEWORKS)[number];

let app: string;
const packed = (name = 'markdown'): string => join(app, 'node_modules/@soroe', name);
const file = (path: string): Promise<string> => Bun.file(join(packed(), path)).text();

beforeAll(async () => {
  app = await mkdtemp(join(tmpdir(), 'soroe-rich-'));
  await Promise.all([packMarkdown(packed()), installUi(packed('ui'))]);
  await mkdir(join(app, 'node_modules/@types'), { recursive: true });
  const installed = (name: string): string =>
    dirname(Bun.resolveSync(`${name}/package.json`, import.meta.dir));
  await Promise.all(
    ['react', 'react-dom', 'scheduler', '@types/react', 'csstype', 'preact', 'hono'].map((name) =>
      symlink(installed(name), join(app, 'node_modules', name)),
    ),
  );
}, PACK_TIME);
afterAll(() => rm(app, { recursive: true, force: true }));

const PAGE: Record<Exclude<Framework, 'preact'>, string> = {
  react: `import { renderToStaticMarkup } from 'react-dom/server';
    const html = (node) => renderToStaticMarkup(node);`,
  hono: `const html = (node) => String(node);`,
};

test('a server writes the buttons and the text, so the page is complete before any script', async () => {
  const drawn = async (framework: Exclude<Framework, 'preact'>): Promise<string> => {
    const entry = join(app, `${framework}.tsx`);
    await Bun.write(
      entry,
      `/** @jsxRuntime automatic */
/** @jsxImportSource ${framework === 'hono' ? 'hono/jsx' : framework} */
import { RichTextEditor } from '@soroe/markdown/${framework}/rich';
${PAGE[framework]}
console.log(html(<RichTextEditor id="note" aria-label="Note" name="note" defaultValue={'A **bold** <b>\\n\\n- [x] done'} rows={4} />));`,
    );
    return Bun.$`bun ${entry}`.cwd(app).text();
  };
  const [react, hono] = await Promise.all([drawn('react'), drawn('hono')]);
  [react, hono].forEach((html) => {
    expect(html).toContain('role="toolbar" aria-label="Formatting" aria-controls="note"');
    ['Bold', 'Italic', 'Link', 'Task list'].forEach((name) => {
      expect(html).toContain(`aria-label="${name}"`);
    });
    // The text as the viewer draws it, HTML in it as letters, until the editor takes its place
    expect(html).toContain('<strong>bold</strong> &lt;b&gt;');
    expect(html).toContain('min-height:calc(4lh + var(--soroe-space-s) * 2)');
    // Sent with a form as Markdown, also when no script ever runs
    expect(html).toMatch(
      /<input type="hidden" name="note" value="A \*\*bold\*\* &lt;b&gt;\s+- \[x\] done"\/?>/u,
    );
    expect(html).not.toContain('contenteditable');
  });
}, 60_000);

test('the engine is one file beside the folders, which only the rich text editor reaches', async () => {
  const names = await Array.fromAsync(new Bun.Glob('**/*.js').scan({ cwd: packed() }));
  const texts = new Map(
    await Promise.all(names.map(async (name) => [name, await file(name)] as const)),
  );
  expect(texts.get('prosemirror.js')).toContain('contenteditable');
  FRAMEWORKS.forEach((framework) => {
    const inFolder = (name: string): string => texts.get(`${framework}/${name}`) ?? '';
    expect(inFolder('rich.js')).toContain("export { RichTextEditor } from './richTextEditor.js';");
    expect(inFolder('index.js')).not.toContain('richTextEditor');
    // Everything the entry for showing and typing Markdown reaches, file by file
    const reached = new Set<string>();
    const follow = (name: string): void => {
      if (reached.has(name)) return;
      reached.add(name);
      [...inFolder(name).matchAll(/["']\.\/(?<file>[\w.-]+\.js)["']/gu)].forEach(
        ([, next = '']) => {
          follow(next);
        },
      );
    };
    follow('index.js');
    expect(reached.size, framework).toBeGreaterThan(3);
    reached.forEach((name) => {
      expect(inFolder(name), `${framework}/${name}`).not.toContain('prosemirror.js');
    });
    const withEngine = names.filter(
      (name) =>
        name.startsWith(`${framework}/`) && (texts.get(name) ?? '').includes('../prosemirror.js'),
    );
    expect(withEngine.length, framework).toBeGreaterThan(0);
    // One file for a page without a bundler: the engine is inside the rich one, not in the other
    expect(texts.get(`${framework}.rich.server.js`)).toContain('contenteditable');
    expect(texts.get(`${framework}.server.js`)).not.toContain('contenteditable');
    expect(texts.get(`${framework}.rich.server.js`)).not.toContain('prosemirror.js');
  });
  expect(texts.get('react/richTextEditor.js')).toStartWith("'use client';");
});

test('an app that shows Markdown pays nothing for the editor, and one that edits gets the engine once', async () => {
  const built = async (source: string): Promise<string> => {
    const entry = join(app, 'size.ts');
    await Bun.write(entry, source);
    const { outputs } = await Bun.build({
      entrypoints: [entry],
      minify: true,
      conditions: ['browser'],
      external: ['preact', 'preact/*'],
    });
    return (await outputs.find((output) => output.path.endsWith('.js'))?.text()) ?? '';
  };
  const viewer = await built(
    `import { Markdown } from '@soroe/markdown/preact';\nconsole.log(Markdown);`,
  );
  const rich = await built(
    `import { RichTextEditor } from '@soroe/markdown/preact/rich';\nimport { Markdown } from '@soroe/markdown/preact';\nconsole.log(RichTextEditor, Markdown);`,
  );
  expect(viewer).not.toContain('contenteditable');
  expect(viewer.length).toBeLessThan(80_000);
  expect(rich).toContain('contenteditable');
  // The reader of Markdown is the same one for both: it is there once, as in the page that only shows
  const times = (js: string): number => js.split('reflinkSearch').length - 1;
  expect(times(viewer)).toBeGreaterThan(0);
  expect(times(rich)).toBe(times(viewer));
  // All of it, with the engine and the buttons of Soroe UI: what an app pays for the rich text editor
  expect(rich.length).toBeLessThan(380_000);
}, 60_000);

test('the package says where it is from, what it exports and whose code is inside', async () => {
  const json = await file('package.json');
  FRAMEWORKS.forEach((framework) => {
    expect(json).toContain(`"./${framework}/rich": {`);
    expect(json).toContain(`"./${framework}.rich.server.js"`);
    expect(json).toContain(`"./${framework}.rich.d.ts"`);
  });
  const notices = await file('THIRD_PARTY_NOTICES.md');
  ['prosemirror-model', 'prosemirror-view', 'orderedmap', 'rope-sequence', 'w3c-keyname'].forEach(
    (name) => {
      expect(notices).toContain(name);
    },
  );
});

test('the types fit each framework and refuse a wrong prop', async () => {
  const check = async (framework: Framework, use: string): Promise<string> => {
    const dir = join(app, `types-${framework}`);
    await Bun.write(
      join(dir, 'use.tsx'),
      `import { RichTextEditor, type RichTextEditorProps, type RichTextEditorWords } from '@soroe/markdown/${framework}/rich';
const words: Partial<RichTextEditorWords> = { bold: 'Strong', linkAddress: 'URL' };
const props: RichTextEditorProps = { value: '# a', onChange: (markdown: string) => markdown, words, rows: 4, readOnly: true };
export const all = [<RichTextEditor {...props} />, ${use}];`,
    );
    await Bun.write(
      join(dir, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          target: 'ESNext',
          lib: ['ESNext', 'DOM', 'DOM.Iterable'],
          module: 'preserve',
          moduleResolution: 'bundler',
          jsx: 'react-jsx',
          jsxImportSource: framework === 'hono' ? 'hono/jsx' : framework,
          strict: true,
          exactOptionalPropertyTypes: true,
          noEmit: true,
          types: [],
        },
      }),
    );
    const { stdout, stderr, exitCode } = await Bun.$`bun check --no-script -p .`
      .cwd(dir)
      .nothrow()
      .quiet();
    return exitCode === 0 ? '' : stdout.toString() + stderr.toString();
  };
  // oxlint-disable-next-line no-restricted-syntax -- 同じフォルダに書いて、1 つずつ見る
  for (const framework of FRAMEWORKS) {
    // oxlint-disable no-await-in-loop -- 同じフォルダに書いて、1 つずつ見る
    expect(await check(framework, '<RichTextEditor />'), framework).toBe('');
    expect(await check(framework, '<RichTextEditor value={1} />'), framework).toContain(
      "Type 'number' is not assignable",
    );
    expect(await check(framework, '<RichTextEditor viewer={{}} />'), framework).toContain(
      'is not assignable',
    );
    // oxlint-enable no-await-in-loop
  }
}, 120_000);
