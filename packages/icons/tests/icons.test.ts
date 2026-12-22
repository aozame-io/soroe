/** The icons as they are in src/, and as the package that npm gets, in all three frameworks. */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { warmChrome } from '../../../tests/chrome';
import { listIcons } from '../list';
import { packIcons } from '../pack';
// oxlint-disable import/no-namespace -- 全部のアイコンを見るため
import * as drawings from '../src/drawings';
import * as icons from '../src/icons';
// oxlint-enable import/no-namespace

warmChrome();

const FRAMEWORKS = ['react', 'preact', 'hono'] as const;
type Framework = (typeof FRAMEWORKS)[number];

let app: string;
const packed = (): string => join(app, 'node_modules/@soroe/icons');

beforeAll(async () => {
  app = await mkdtemp(join(tmpdir(), 'soroe-icons-'));
  await packIcons(packed());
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
}, 60_000);
afterAll(() => rm(app, { recursive: true, force: true }));

test('each drawing has one component of the same name, a group and words to find it by', async () => {
  const listed = await listIcons();
  const named = (key: string): string => `${key.charAt(0).toUpperCase()}${key.slice(1)}Icon`;
  expect(listed.map(({ name }) => name).toSorted()).toEqual(
    Object.keys(drawings).map(named).toSorted(),
  );
  expect(listed.map(({ name }) => name).toSorted()).toEqual(Object.keys(icons).toSorted());
  expect(new Set(listed.map(({ d }) => d)).size).toBe(listed.length);
  for (const { group, name, words, d } of listed) {
    expect(group, name).not.toBe('');
    expect(words, name).toMatch(/^[A-Z][^.]+\.$/u);
    expect(d, name).toBe(
      new Map(Object.entries(drawings)).get(name.charAt(0).toLowerCase() + name.slice(1, -4)) ?? '',
    );
  }
});

const PAGE: Record<Framework, string> = {
  react: `import { renderToStaticMarkup } from 'react-dom/server';
    export const html = (node) => renderToStaticMarkup(node);`,
  preact: `import { options } from 'preact';
    const text = (node) => typeof node.type !== 'string' ? text(node.type(node.props)) :
      '<' + node.type + Object.entries(node.props).filter(([k]) => k !== 'children')
        .map(([k, v]) => ' ' + k + '="' + (k === 'style' ? css(v) : v) + '"').join('') + '>' +
      (node.props.children ? text(node.props.children) : '') + '</' + node.type + '>';
    const css = (style) => typeof style === 'string' ? style : Object.entries(style)
      .map(([k, v]) => k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()) + ':' + v).join(';');
    export const html = (node) => text(node);`,
  hono: `export const html = (node) => String(node);`,
};

test('each component draws its own drawing, also with the Preact of Soroe itself', () => {
  const paths = new Map(Object.entries(drawings));
  for (const [name, icon] of Object.entries(icons)) {
    const { type, props } = icon({ style: 'color:red' });
    expect(type).toBe('svg');
    expect(props).toMatchObject({
      'aria-hidden': 'true',
      style: 'vertical-align:-0.125em;color:red',
      children: {
        type: 'path',
        props: { d: paths.get(name[0]?.toLowerCase() + name.slice(1, -4)) },
      },
    });
    expect(icon({}).props).toMatchObject({ style: { verticalAlign: '-0.125em' } });
  }
});

/** What a server writes for each way to use an icon. */
async function drawn(framework: Framework): Promise<string[]> {
  const file = join(app, `${framework}.tsx`);
  const source = framework === 'hono' ? 'hono/jsx' : framework;
  await Bun.write(
    file,
    `/** @jsxRuntime automatic */
/** @jsxImportSource ${source} */
import { SearchIcon } from '@soroe/icons/${framework}';
${PAGE[framework]}
console.log(JSON.stringify([
  html(<SearchIcon />),
  html(<SearchIcon size={24} strokeWidth={1} label="Find" id="a" />),
  html(<SearchIcon aria-label="Find" style={{ color: 'red' }} />),
  html(<SearchIcon aria-labelledby="a" color="var(--accent)" />),
  html(<SearchIcon label="" />),
]));`,
  );
  const printed: unknown = await Bun.$`bun ${file}`.cwd(app).json();
  if (!Array.isArray(printed)) throw new Error('no list');
  return printed.map(String);
}

test('all frameworks draw the same: the size of the text, its color, silent without a name', async () => {
  const [react, preact, hono] = await Promise.all(FRAMEWORKS.map(drawn));
  expect(preact).toEqual(react ?? []);
  expect(hono).toEqual(react ?? []);
  const [plain = '', named = '', styled = '', pointing = '', empty = ''] = react ?? [];
  const line = 'stroke-linecap="round" stroke-linejoin="round"';
  expect(plain).toBe(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="var(--soroe-icon-stroke, 1.3)" ${line} aria-hidden="true" style="vertical-align:-0.125em"><path d="${drawings.search}"></path></svg>`,
  );
  expect(named).toContain('width="24" height="24"');
  expect(named).toContain(`stroke-width="1" ${line} id="a" role="img" aria-label="Find"`);
  expect(named).not.toContain('aria-hidden');
  expect(styled).toContain(
    'aria-label="Find" role="img" style="vertical-align:-0.125em;color:red"',
  );
  expect(pointing).toContain('color="var(--accent)" role="img"');
  expect(pointing).toContain('aria-labelledby="a"');
  expect(pointing).toContain('forced-color-adjust:auto'); // high contrast wins over the color
  expect(pointing).not.toContain('aria-hidden');
  expect(empty).toBe(plain); // an empty name is none
}, 30_000);

test('an app gets only the icons it imports, and nothing that React runs in the browser alone', async () => {
  const sizes = await Promise.all(
    FRAMEWORKS.map(async (framework) => {
      const entry = join(app, `one-${framework}.ts`);
      await Bun.write(
        entry,
        `import { SearchIcon } from '@soroe/icons/${framework}';\nconsole.log(SearchIcon);`,
      );
      const { outputs } = await Bun.build({
        entrypoints: [entry],
        minify: true,
        external: FRAMEWORKS.flatMap((name) => [name, `${name}/*`]),
      });
      const js = (await outputs[0]?.text()) ?? '';
      expect(js).toContain(drawings.search);
      expect(js).not.toContain(drawings.check);
      return js.length;
    }),
  );
  expect(Math.max(...sizes)).toBeLessThan(900);
  expect(await Bun.file(join(packed(), 'react.js')).text()).not.toContain('use client');
});

test('the types fit each framework, show a picture, and refuse a wrong prop', async () => {
  const check = async (framework: Framework, use: string): Promise<string> => {
    const dir = join(app, `types-${framework}`);
    await Bun.write(
      join(dir, 'use.tsx'),
      `import { SearchIcon, type Icon } from '@soroe/icons/${framework}';
const items: { icon: Icon }[] = [{ icon: SearchIcon }];
export const all = items.map(({ icon: One }) => <One size="2em" class="x" />);
export const one = <p>${use}</p>;`.replace(
        'class="x"',
        framework === 'react' ? 'className="x"' : 'class="x"',
      ),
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
  for (const framework of FRAMEWORKS) {
    // oxlint-disable no-await-in-loop -- 同じフォルダに書いて、1 つずつ見る
    expect(await check(framework, '<SearchIcon label="Find" />')).toBe('');
    expect(await check(framework, '<SearchIcon size={true} />'), framework).toContain(
      "Type 'boolean' is not assignable",
    );
    const dts = await Bun.file(join(packed(), `${framework}.d.ts`)).text();
    expect(dts).toMatch(
      /\/\*\* !\[\]\(data:image\/svg\+xml;base64,[\w+/=]+\) Find, [^*]+ \*\/\nexport declare const SearchIcon: Icon;/u,
    );
    // oxlint-enable no-await-in-loop
  }
}, 60_000);

function chrome(): Bun.WebView {
  const path = process.env['BUN_CHROME_PATH'];
  return new Bun.WebView({
    backend: {
      type: 'chrome',
      url: false,
      argv: process.getuid?.() === 0 ? ['--no-sandbox'] : [],
      ...(path === undefined || path === '' ? {} : { path }),
    },
    width: 400,
    height: 300,
  });
}

test('a theme sets the line of all icons in it, and an icon its own line and color', async () => {
  const { stdout } = await Bun.$`bun ${join(app, 'react.tsx')}`.cwd(app).quiet();
  const [plain = '', thin = '', , colored = ''] = JSON.parse(stdout.toString()) as string[];
  await using page = chrome();
  await page.navigate(
    `data:text/html,${encodeURIComponent(
      `<p style="color:rgb(1,2,3);font-size:20px">${plain}</p>
<p style="--soroe-icon-stroke:2;--accent:rgb(4,5,6)">${plain}${thin}${colored}</p>`,
    )}`,
  );
  const looks = await page.evaluate<string[]>(`[...document.querySelectorAll('svg')].map((svg) => {
    const { stroke, strokeWidth, width } = getComputedStyle(svg);
    return [stroke, strokeWidth, width].join(' ');
  })`);
  expect(looks).toEqual([
    'rgb(1, 2, 3) 1.3px 20px',
    'rgb(0, 0, 0) 2px 16px',
    'rgb(0, 0, 0) 1px 24px',
    'rgb(4, 5, 6) 2px 16px',
  ]);
}, 30_000);

test('no icon leaves its box', async () => {
  await using page = chrome();
  await page.navigate('data:text/html,<svg viewBox="0 0 16 16"><path/></svg>');
  const boxes = await page.evaluate<number[][]>(
    `${JSON.stringify(Object.values(drawings))}.map((d) => {
      const path = document.querySelector('path');
      path.setAttribute('d', d);
      const { x, y, width, height } = path.getBBox();
      return [x, y, x + width, y + height];
    })`,
  );
  const out = Object.keys(drawings).filter((_, i) => {
    const box = boxes[i] ?? [];
    return box.length !== 4 || box.some((at) => at < 0.65 || at > 15.35);
  });
  expect(out).toEqual([]);
}, 30_000);
