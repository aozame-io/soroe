/** The icons as they are in src/, and as the package that npm gets, in all three frameworks. */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { warmChrome } from '../../../tests/chrome';
import { packIcons } from '../pack';
import { parts } from '../parts';
// oxlint-disable import/no-namespace -- 全部のアイコンを見るため
import * as drawings from '../src/drawings';
import * as solidDrawings from '../src/drawings.solid';
// oxlint-enable import/no-namespace
import { chrome } from './page';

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

const PAGE: Record<Framework, string> = {
  react: `import { renderToStaticMarkup } from 'react-dom/server';
    export const html = (node) => renderToStaticMarkup(node);`,
  preact: `import { options } from 'preact';
    const text = (node) => typeof node.type !== 'string' ? text(node.type(node.props)) :
      '<' + node.type + Object.entries(node.props).filter(([k, v]) => k !== 'children' && v !== undefined)
        .map(([k, v]) => ' ' + k + '="' + (k === 'style' ? css(v) : v) + '"').join('') + '>' +
      [node.props.children ?? []].flat().map(text).join('') + '</' + node.type + '>';
    const css = (style) => typeof style === 'string' ? style : Object.entries(style)
      .map(([k, v]) => k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()) + ':' + v).join(';');
    export const html = (node) => text(node);`,
  hono: `export const html = (node) => String(node);`,
};

/** What a server writes for each way to use an icon. */
async function drawn(framework: Framework): Promise<string[]> {
  const file = join(app, `${framework}.tsx`);
  const source = framework === 'hono' ? 'hono/jsx' : framework;
  await Bun.write(
    file,
    `/** @jsxRuntime automatic */
/** @jsxImportSource ${source} */
import { CheckIcon, InfoSolidIcon, SearchIcon, StarIcon } from '@soroe/icons/${framework}';
import { InfoIcon } from '@soroe/icons/${framework}/solid';
${PAGE[framework]}
console.log(JSON.stringify([
  html(<SearchIcon />),
  html(<SearchIcon size={24} strokeWidth={1} label="Find" id="a" />),
  html(<SearchIcon aria-label="Find" style={{ color: 'red' }} />),
  html(<SearchIcon aria-labelledby="a" color="var(--accent)" />),
  html(<SearchIcon label="" />),
  html(<CheckIcon />),
  html(<StarIcon tone={0.2} />),
  html(<StarIcon fill="gold" />),
  html(<InfoSolidIcon />),
  html(<InfoIcon />),
  html(<StarIcon solid />),
  html(<StarIcon solid={false} />),
  html(<InfoSolidIcon solid />),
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
  const [plain = '', named = '', styled = '', pointing = '', empty = '', ...styles] = react ?? [];
  const line =
    'stroke-linecap="var(--soroe-icon-cap, round)" stroke-linejoin="var(--soroe-icon-join, round)"';
  const fill = (tone: string, color = 'currentColor'): string =>
    `fill="${color}" fill-opacity="${tone}" fill-rule="evenodd"`;
  const search = parts(drawings.search);
  const inSolid = 'var(--soroe-icon-solid, 0)';
  const filled = parts(solidDrawings.search);
  // The drawing for a solid theme comes with it, unseen until the theme asks for it. The attributes
  // are the line icon, for a browser that cannot read the styles
  expect(plain).toBe(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="calc(1px * (var(--soroe-icon-stroke, 1.3) + 0.3 * ${inSolid}))" ${line} aria-hidden="true" style="vertical-align:-0.125em"><path d="${search.shapes}" ${fill('0')} style="fill-opacity:max(var(--soroe-icon-tone, 0), ${inSolid});opacity:calc(1 - ${inSolid})"></path><path d="${search.lines}" style="opacity:calc(1 - ${inSolid})"></path><path d="${filled.lines}" opacity="0" style="opacity:${inSolid}"></path></svg>`,
  );
  const [check = '', twoTone = '', gold = '', solid = '', solidOnly = '', ...asked] = styles;
  const [on = '', off = '', always = ''] = asked;
  expect(on).toContain('style="vertical-align:-0.125em;--soroe-icon-solid:1"');
  expect(off).toContain('style="vertical-align:-0.125em;--soroe-icon-solid:0"');
  expect(always).toBe(solid); // a solid icon is solid whatever it is told
  // Only lines: one path, and nothing to fill
  expect(check).toContain(`><path d="${drawings.check}"></path></svg>`);
  expect(twoTone).toContain(
    `<path d="${drawings.star}" ${fill('0.2')} style="fill-opacity:max(0.2, ${inSolid})"></path></svg>`,
  );
  expect(gold).toContain('viewBox="0 0 16 16" fill="none"');
  expect(gold).toContain(`<path d="${drawings.star}" ${fill('1', 'gold')}></path></svg>`);
  expect(solid).toContain('stroke-width="var(--soroe-icon-solid-stroke, 1.6)"');
  expect(solid).toContain(`<path d="${solidDrawings.info}" ${fill('1')}></path></svg>`);
  expect(solidOnly).toBe(solid); // `<framework>/solid` has the solid icons under the plain names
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
      // Nor the drawings of the solid icons, which are in the same file
      expect(js).not.toContain(solidDrawings.info);
      return js.length;
    }),
  );
  // With the drawing for a solid theme, which the search icon has, and the look without a theme in
  // the attributes
  expect(Math.max(...sizes)).toBeLessThan(1900);
  expect(await Bun.file(join(packed(), 'react.js')).text()).not.toContain('use client');
});

test('the types fit each framework, show a picture, and refuse a wrong prop', async () => {
  const check = async (framework: Framework, use: string): Promise<string> => {
    const dir = join(app, `types-${framework}`);
    await Bun.write(
      join(dir, 'use.tsx'),
      `import { SearchIcon, SearchSolidIcon, type Icon } from '@soroe/icons/${framework}';
import { StarIcon } from '@soroe/icons/${framework}/solid';
const items: { icon: Icon }[] = [{ icon: SearchIcon }, { icon: SearchSolidIcon }, { icon: StarIcon }];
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
  // oxlint-disable-next-line no-restricted-syntax -- 同じフォルダに書いて、1 つずつ見る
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
    expect(dts).toMatch(
      /\/\*\* !\[\]\(data:image\/svg\+xml;base64,[\w+/=]+\) Find, [^*]+ \*\/\nexport declare const SearchSolidIcon: Icon;/u,
    );
    // oxlint-enable no-await-in-loop
  }
}, 60_000);

test('a theme sets the line of all icons in it, and an icon its own line and color', async () => {
  const { stdout } = await Bun.$`bun ${join(app, 'react.tsx')}`.cwd(app).quiet();
  const all = JSON.parse(stdout.toString()) as string[];
  const [plain = '', thin = ''] = all;
  const [colored = '', solid = ''] = [all[3], all[8]];
  await using page = chrome();
  await page.navigate(
    `data:text/html,${encodeURIComponent(
      `<p style="color:rgb(1,2,3);font-size:20px">${plain}</p>
<p style="--soroe-icon-stroke:2;--accent:rgb(4,5,6)">${plain}${thin}${colored}</p>
<p style="--soroe-icon-tone:0.2;--soroe-icon-cap:square;--soroe-icon-join:miter">${plain}${solid}</p>
<p style="--soroe-icon-solid:1">${plain}${all[11] ?? ''}${all[5] ?? ''}</p><p>${all[10] ?? ''}</p>`,
    )}`,
  );
  const looks = await page.evaluate<string[]>(`[...document.querySelectorAll('svg')].map((svg) => {
    const { stroke, strokeWidth, width, strokeLinecap, strokeLinejoin } = getComputedStyle(svg);
    const { fill, fillOpacity } = getComputedStyle(svg.querySelector('path'));
    const seen = [...svg.querySelectorAll('path')].map((path) => getComputedStyle(path).opacity);
    return [stroke, strokeWidth, width, strokeLinecap, strokeLinejoin, fill, fillOpacity, seen.join('')].join(' ');
  })`);
  expect(looks).toEqual([
    // The last: which paths are seen. Of a search icon the line drawing, and not the one for solid
    'rgb(1, 2, 3) 1.3px 20px round round rgb(1, 2, 3) 0 110',
    'rgb(0, 0, 0) 2px 16px round round rgb(0, 0, 0) 0 110',
    'rgb(0, 0, 0) 1px 24px round round rgb(0, 0, 0) 0 110',
    'rgb(4, 5, 6) 2px 16px round round rgb(4, 5, 6) 0 110',
    // Two-tone and sharp are the theme's; a solid icon stays filled and has its own line
    'rgb(0, 0, 0) 1.3px 16px square miter rgb(0, 0, 0) 0.2 110',
    'rgb(0, 0, 0) 1.6px 16px square miter rgb(0, 0, 0) 1 1',
    // A solid theme: the other drawing is seen and the line is heavier; an icon can still say no;
    // one of lines alone only gets the heavier line
    'rgb(0, 0, 0) 1.6px 16px round round rgb(0, 0, 0) 1 001',
    'rgb(0, 0, 0) 1.3px 16px round round rgb(0, 0, 0) 0 1',
    'rgb(0, 0, 0) 1.6px 16px round round none 1 1',
    // And outside a solid theme, an icon can ask for it
    'rgb(0, 0, 0) 1.6px 16px round round rgb(0, 0, 0) 1 1',
  ]);
}, 30_000);
