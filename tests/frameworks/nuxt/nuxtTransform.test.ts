/** The steps that a module of a Nuxt project goes through (src/compile/frameworks/nuxt/transform.ts). */
import { expect, test } from 'bun:test';

import { directImports } from '../../../src/compile/frameworks/nuxt/projectPlugin';
import {
  componentMap,
  directComponents,
  injectComponents,
  injectConstants,
  injectDefines,
  injectKeys,
} from '../../../src/compile/frameworks/nuxt/transform';

const component = (name: string, mode = 'all') => ({
  name,
  filePath: `/c/${name}.${mode}.vue`,
  export: 'default',
  mode,
});
const components = componentMap([
  component('Clock', 'server'),
  component('Clock', 'client'),
  component('ProductCard'),
]);

test('of a .client / .server pair, the client one is used', () => {
  expect(components.get('Clock')?.filePath).toBe('/c/Clock.client.vue');
});

test('tags are resolved to imports, lazy ones too', () => {
  const code =
    'const a = _resolveComponent("product-card"), b = _resolveComponent("LazyProductCard"), c = _resolveComponent("Other");';
  expect(injectComponents(code, components, '/x.vue')).toBe(
    'import { default as __nuxt_component_ProductCard } from "/c/ProductCard.all.vue";\n' +
      'const a = __nuxt_component_ProductCard, b = __nuxt_component_ProductCard, c = _resolveComponent("Other");',
  );
  // a component that uses itself
  expect(injectComponents(code, components, '/c/ProductCard.all.vue')).toBe(code);
});

test('#components imports go to the files', () => {
  expect(
    directComponents("import { Clock, LazyClock as Later } from '#components';", components),
  ).toBe(
    'import { default as Clock } from "/c/Clock.client.vue";\nimport { default as Later } from "/c/Clock.client.vue";',
  );
  expect(() => directComponents("import { Nope } from '#components';", components)).toThrow('Nope');
});

const keyed = [
  { name: 'useState', argumentLength: 2 },
  { name: 'useFetch', argumentLength: 3 },
];
const withKeys = (code: string): string =>
  injectKeys(code, keyed, '/x.ts').replaceAll(/"\$[\da-z]+"/gu, 'KEY');

test.each([
  ['useState()', 'useState(KEY)'],
  ["useState('a')", "useState('a', KEY)"],
  ["useState('a', () => 1)", "useState('a', () => 1)"],
  ['useState(() => ({ a: 1, b: [2, 3] }))', 'useState(() => ({ a: 1, b: [2, 3] }), KEY)'],
  ['useState<Map<string, () => void>>(() => x)', 'useState<Map<string, () => void>>(() => x, KEY)'],
  ['useFetch(\n  url, // a, b)\n  { a },\n)', 'useFetch(\n  url, // a, b)\n  { a },KEY\n)'],
  // oxlint-disable-next-line no-template-curly-in-string -- テンプレート文字列を含む変換前後のコード
  ['useFetch(`/a/${f("}", 1)}`)', 'useFetch(`/a/${f("}", 1)}`, KEY)'],
  [
    String.raw`useFetch(u.replace(/[),]/g, "\")"))`,
    String.raw`useFetch(u.replace(/[),]/g, "\")"), KEY)`,
  ],
  ['useFetch(a / b /* , */)', 'useFetch(a / b, KEY /* , */)'],
  ['useFetch(...args)', 'useFetch(...args)'],
  ['app.useState()', 'app.useState()'],
  ['function useState() {}', 'function useState() {}'],
  ['useOther()', 'useOther()'],
  ['useState(', 'useState('],
  ['a = useState < b', 'a = useState < b'],
])('keys: %s', (code, expected) => {
  expect(withKeys(code)).toBe(expected);
});

test('two calls get two keys, the same ones every time', () => {
  const code = 'useState(); useState();';
  const [a, b] = [...injectKeys(code, keyed, '/x.ts').matchAll(/"(\$\w+)"/gu)].map((m) => m[1]);
  expect(a).not.toBe(b);
  expect(injectKeys(code, keyed, '/x.ts')).toBe(injectKeys(code, keyed, '/x.ts'));
});

test('constants of the browser build', () => {
  expect(injectConstants('import.meta.client && process.server && import.meta.url')).toBe(
    'true && false && import.meta.url',
  );
  expect(injectConstants('const v = __NUXT_VERSION__ || x.__NUXT_VERSION__;')).toBe(
    'const v = "" || x.__NUXT_VERSION__;',
  );
  expect(injectConstants('import.meta.dev; globalThis.requestIdleCallback || f')).toBe(
    'false; globalThis.requestIdleCallback?.bind(globalThis) || f',
  );
});

test('vite.define', () => {
  const define = { __A__: '"a"', __B__: '1 + 1', __AB__: 'x.y' };
  expect(injectDefines('f(__A__, __B__, __AB__, o.__A__, "__A__")', define)).toBe(
    'f("a", (1 + 1), x.y, o.__A__, "__A__")',
  );
});

test('aliases are written as files into every kind of import', () => {
  const resolve = (spec: string): string | undefined =>
    spec.startsWith('~/') ? `/app/${spec.slice(2)}.ts` : undefined;
  expect(
    directImports(
      "import a from '~/a'; import '~/b'; import('~/c'); export * from '~/d'; import e from 'e';",
      resolve,
    ),
  ).toBe(
    'import a from "/app/a.ts"; import "/app/b.ts"; import("/app/c.ts"); export * from "/app/d.ts"; import e from \'e\';',
  );
});
