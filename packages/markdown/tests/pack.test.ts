/* oxlint-disable no-script-url -- the addresses that must not get through */
/** The Markdown parts as the package that npm gets: the same HTML from all three frameworks, with its CSS and types. */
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

beforeAll(async () => {
  app = await mkdtemp(join(tmpdir(), 'soroe-markdown-'));
  // The editor takes its buttons from @soroe/ui, as an app has it: from the package
  await Promise.all([packMarkdown(packed()), installUi(packed('ui'))]);
  await mkdir(join(app, 'node_modules/@types'), { recursive: true });
  const installed = (name: string): string =>
    dirname(Bun.resolveSync(`${name}/package.json`, import.meta.dir));
  await Promise.all(
    [
      'react',
      'react-dom',
      'scheduler',
      '@types/react',
      '@types/react-dom',
      'csstype',
      'preact',
      'hono',
    ].map((name) => symlink(installed(name), join(app, 'node_modules', name))),
  );
  // Preact has no server renderer in this repository, and the part has a hook: happy-dom draws it
  await symlink(
    installed('@happy-dom/global-registrator'),
    join(app, 'node_modules/@happy-dom-registrator'),
  );
}, PACK_TIME);
afterAll(() => rm(app, { recursive: true, force: true }));

const PAGE: Record<Framework, string> = {
  react: `import { renderToStaticMarkup } from 'react-dom/server';
    export const html = (node) => renderToStaticMarkup(node);`,
  preact: `import { GlobalRegistrator } from '@happy-dom-registrator';
    import { render } from 'preact';
    GlobalRegistrator.register();
    export const html = (node) => {
      const host = document.createElement('div');
      render(node, host);
      return host.innerHTML;
    };`,
  hono: `export const html = (node) => String(node);`,
};

const TEXT = [
  '# Title',
  'A **bold** [link](https://a.example "T") and `code` &copy;  \nnext ![Box](/box.png)',
  '> quote',
  '- [x] done\n- [ ] open\n  1. inner',
  '3. three\n\n4. four',
  '| A | B |\n| :- | -: |\n| 1 | ~~2~~ |',
  '```ts\nconst a = 1 < 2;\n```',
  '---',
  'a <script>alert(1)</script> [x](javascript:alert(1))',
].join('\n\n');

const PAGES = `
const text = ${JSON.stringify(TEXT)};
const pages = [
  <Markdown text={text} />,
  <Markdown text={text} headingLevel={3} breaks images={false} newTab />,
  <MarkdownStyles nonce="abc" />,
  <MarkdownEditor id="note" aria-label="Note" name="note" defaultValue="- a <b>" viewer={{ breaks: true }} />,
];`;

/** What each framework writes for the same text. */
async function drawn(framework: Framework): Promise<string[]> {
  const file = join(app, `${framework}.tsx`);
  const source = framework === 'hono' ? 'hono/jsx' : framework;
  await Bun.write(
    file,
    `/** @jsxRuntime automatic */
/** @jsxImportSource ${source} */
import { Markdown, MarkdownEditor, MarkdownStyles } from '@soroe/markdown/${framework}';
${PAGE[framework]}
${PAGES}
console.log(JSON.stringify(pages.map(html)));`,
  );
  const printed: unknown = await Bun.$`bun ${file}`.cwd(app).json();
  if (!Array.isArray(printed)) throw new Error('no list');
  return printed.map(String);
}

/**
 * The HTML without what the frameworks write differently for the same page: the form of an empty
 * attribute and of an element without an end, and the case of `tabindex`. Preact draws in a page
 * here, where a set box is no attribute.
 */
const plain = (html: string): string =>
  html
    .replaceAll('=""', '')
    .replaceAll('tabIndex', 'tabindex')
    .replaceAll('/>', '>')
    .replaceAll(' checked', '');

let pages: Record<Framework, string[]>;
const pageOf = (framework: Framework, at: number): string => pages[framework][at] ?? '';

test('all three frameworks write the same page on a server, complete without a script', async () => {
  const [react = [], preact = [], hono = []] = await Promise.all(FRAMEWORKS.map(drawn));
  pages = { react, preact, hono };
  [0, 1].forEach((at) => {
    const html = plain(pageOf('react', at));
    expect(html).not.toBe('');
    expect(plain(pageOf('preact', at))).toBe(html);
    expect(plain(pageOf('hono', at))).toBe(html);
  });
  const page = plain(pageOf('react', 0));
  expect(page).toStartWith(
    '<div class="soroe-markdown"><h1 class="soroe-markdown-heading soroe-markdown-is-1">Title</h1><p>A <strong>bold</strong> <a class="soroe-markdown-link" href="https://a.example" title="T">link</a> and <code class="soroe-markdown-code" dir="ltr">code</code> ©<br>next <img class="soroe-markdown-image" src="/box.png" alt="Box" loading="lazy"></p>',
  );
  expect(page).toContain(
    '<pre class="soroe-markdown-block" tabindex="0"><code dir="ltr" class="language-ts">const a = 1 &lt; 2;</code></pre>',
  );
  expect(page).toContain('<p>a &lt;script&gt;alert(1)&lt;/script&gt; x</p>');
  expect(pageOf('react', 0)).toContain('type="checkbox" disabled="" checked=""/>done');
  expect(page).not.toContain('<script');
  expect(page).not.toContain('javascript:');
  const other = plain(pageOf('react', 1));
  expect(other).toContain('<h3 class="soroe-markdown-heading soroe-markdown-is-1">Title</h3>');
  expect(other).toContain('target="_blank" rel="noopener noreferrer"');
  expect(other).toContain(
    '<a class="soroe-markdown-link" href="/box.png" target="_blank" rel="noopener noreferrer">Box</a>',
  );
  expect(other).not.toContain('<img');
}, 60_000);

test('every class in the HTML has its rule in the stylesheet, in the layer of Soroe UI', async () => {
  const css = await Bun.file(join(packed(), 'styles.css')).text();
  expect(css.startsWith('@layer soroe {')).toBe(true);
  const used = new Set(
    [...pageOf('react', 0).matchAll(/class="(?<names>[^"]+)"/gu)].flatMap(
      (match) => match.groups?.['names']?.split(' ') ?? [],
    ),
  );
  const own = [...used].filter((name) => name.startsWith('soroe-markdown'));
  expect(own.length).toBeGreaterThan(12);
  expect(own.filter((name) => !css.includes(`.${name}`))).toEqual([]);
});

test('only hono on a server draws the styles itself, with the nonce of the page', async () => {
  const css = await Bun.file(join(packed(), 'styles.css')).text();
  expect(pageOf('react', 2)).toBe('');
  expect(pageOf('preact', 2)).toBe('');
  expect(pageOf('hono', 2)).toBe(`<style nonce="abc">${css}</style>`);
});

test('an app gets the reader of Markdown once, and in React the part is a server component', async () => {
  const entry = join(app, 'one.ts');
  await Bun.write(
    entry,
    `import { Markdown } from '@soroe/markdown/preact';\nconsole.log(Markdown);`,
  );
  const { outputs } = await Bun.build({
    entrypoints: [entry],
    minify: true,
    conditions: ['browser'],
    external: ['preact', 'preact/*'],
  });
  const js = (await outputs.find((file) => file.path.endsWith('.js'))?.text()) ?? '';
  const css = (await outputs.find((file) => file.path.endsWith('.css'))?.text()) ?? '';
  expect(js).toContain('soroe-markdown-heading');
  expect(css).toContain('.soroe-markdown-heading');
  // All of it, with marked inside: what an app pays for showing Markdown
  expect(js.length).toBeLessThan(80_000);
  const [folder, server, reader, notices] = await Promise.all(
    ['react/markdown.js', 'react.server.js', 'marked.js', 'THIRD_PARTY_NOTICES.md'].map((file) =>
      Bun.file(join(packed(), file)).text(),
    ),
  );
  // No hook that needs the browser: Next.js draws it on the server, and sends no script for it
  expect(folder).not.toContain('use client');
  const shared = /from "\.\/(?<file>chunk-\w+\.js)"/u.exec(folder ?? '')?.groups?.['file'] ?? '';
  const chunk = await Bun.file(join(packed(), 'react', shared)).text();
  expect(chunk).toContain('from "../marked.js"');
  expect(reader).toContain('Lexer');
  expect(server).not.toContain('marked.js');
  expect(notices).toContain('MIT');
  expect(notices).toContain('marked');
});

test('the types fit each framework and refuse a wrong prop', async () => {
  const check = async (framework: Framework, use: string): Promise<string> => {
    const dir = join(app, `types-${framework}`);
    await Bun.write(
      join(dir, 'use.tsx'),
      `import { Markdown, MarkdownEditor, MarkdownStyles, type MarkdownEditorProps, type MarkdownEditorWords, type MarkdownProps } from '@soroe/markdown/${framework}';
const props: MarkdownProps = { text: '# a', headingLevel: 2, breaks: true, images: false, newTab: true };
const words: Partial<MarkdownEditorWords> = { bold: 'Strong' };
const editor: MarkdownEditorProps = { value: '# a', onChange: (text: string) => text, viewer: { breaks: true }, words, rows: 4 };
export const all = [<Markdown {...props} />, <MarkdownStyles />, <MarkdownEditor {...editor} />, ${use}];`,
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
  /* oxlint-disable no-await-in-loop, no-restricted-syntax -- 同じフォルダに書いて、1 つずつ見る */
  for (const framework of FRAMEWORKS) {
    expect(await check(framework, '<Markdown text="a" />'), framework).toBe('');
    expect(await check(framework, '<Markdown text={1} />'), framework).toContain(
      "Type 'number' is not assignable",
    );
    expect(await check(framework, '<Markdown text="a" headingLevel={7} />'), framework).toContain(
      'is not assignable',
    );
  }
  /* oxlint-enable no-await-in-loop, no-restricted-syntax */
}, 120_000);

test('the editor is complete in the HTML of a server: the field with its text, every button named, nothing locked', () => {
  // Preact draws in a page here, where the text of a field is no HTML; hono also writes it as an attribute
  const bare = (framework: Framework): string =>
    plain(pageOf(framework, 3))
      .replace(/ value="[^"]*"/u, '')
      .replace(/(?<=<textarea[^>]*>)[^<]*/u, '');
  const html = bare('react');
  expect(bare('preact')).toBe(html);
  expect(bare('hono')).toBe(html);
  (['react', 'hono'] as const).forEach((framework) => {
    expect(pageOf(framework, 3)).toContain('>- a &lt;b&gt;</textarea>');
  });
  expect(html).toStartWith(
    '<div class="soroe-markdownEditor-editor"><div role="toolbar" aria-label="Formatting" aria-controls="note" class="soroe-markdownEditor-tools"><button type="button" title="Bold" aria-label="Bold" tabindex="0" class="soroe-toolbar-tool"><svg class="soroe-markdownEditor-icon" viewBox="0 0 16 16" aria-hidden="true">',
  );
  expect(html).toEndWith(
    '<textarea aria-label="Note" id="note" name="note" class="soroe-markdownEditor-text" rows="8"></textarea></div>',
  );
  expect(html.match(/<button /gu)).toHaveLength(11);
  expect(html).not.toMatch(/readonly|disabled| hidden/iu);
});

test('in React the editor is for the browser, and showing Markdown alone does not bring it', async () => {
  const [editor, viewer, index] = await Promise.all(
    ['react/markdownEditor.js', 'react/markdown.js', 'react/index.js'].map((file) =>
      Bun.file(join(packed(), file)).text(),
    ),
  );
  expect(editor).toStartWith("'use client';");
  expect(index).toContain("export { MarkdownEditor } from './markdownEditor.js';");
  // Everything `Markdown` reaches: a framework refuses a server component that imports state
  const read = (file: string): Promise<string> => Bun.file(join(packed(), 'react', file)).text();
  const reached = new Map<string, string>([['markdown.js', viewer ?? '']]);
  const follow = async (js: string): Promise<void> => {
    const next = Array.from(
      js.matchAll(/["']\.\/(?<file>[\w.-]+\.js)["']/gu),
      ([, file = '']) => file,
    ).filter((file) => !reached.has(file));
    const texts = await Promise.all(next.map(read));
    next.forEach((file, i) => void reached.set(file, texts[i] ?? ''));
    await Promise.all(texts.map(follow));
  };
  await follow(viewer ?? '');
  expect(reached.size).toBeGreaterThan(1);
  expect([...reached.values()].join('\n')).not.toMatch(/useState|useEffect|useRef|@soroe\/ui/u);
  // The editors themselves are in files that only they reach; `markdownEditor.js` reaches its one
  const files = await Array.fromAsync(new Bun.Glob('*.js').scan({ cwd: join(packed(), 'react') }));
  const texts = await Promise.all(
    files.map(
      async (file) => [file, await Bun.file(join(packed(), 'react', file)).text()] as const,
    ),
  );
  const withUi = texts
    .filter(([, js]) => js.includes('from "@soroe/ui/react"'))
    .map(([file]) => file);
  expect(withUi.filter((file) => reached.has(file))).toEqual([]);
  expect(withUi.some((file) => (editor ?? '').includes(`from "./${file}"`))).toBe(true);
});
