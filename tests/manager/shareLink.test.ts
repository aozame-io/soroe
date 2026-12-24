/** What "copy link" copies in a catalog with `share`, and where it stays the address bar. */
import { beforeAll, beforeEach, expect, test } from 'bun:test';

// oxlint-disable-next-line import/no-namespace -- 型だけ（本体は setupDom の後に import する）
import type * as ShareLinkModule from '../../src/client/manager/shareLink';
// oxlint-disable-next-line import/no-namespace -- 同上
import type * as StateModule from '../../src/client/manager/state';
import { setupDom } from '../dom';

const BASE = 'https://ui.example.com/';
setupDom(
  `<script type="application/json" id="soroe-config">${JSON.stringify({ share: { url: BASE, pictures: true, image: 'all.png' } })}</script>`,
);

let link: typeof ShareLinkModule;
let state: typeof StateModule.state;
const entry = (id: string, type: 'story' | 'docs', name: string) => ({
  id,
  type,
  name,
  title: 'Forms/Button',
  exportName: name,
  importPath: './Button.stories.tsx',
  tags: [],
});
const at = (href: string): void => {
  Object.assign(globalThis, { location: new URL(href) });
};

beforeAll(async () => {
  link = await import('../../src/client/manager/shareLink');
  ({ state } = await import('../../src/client/manager/state'));
  state.index = {
    v: 5,
    entries: {
      'button--primary': entry('button--primary', 'story', 'Primary'),
      'button--docs': entry('button--docs', 'docs', 'Docs'),
    },
  };
});
beforeEach(() => {
  state.selectedId = 'button--primary';
  state.page = undefined;
  state.compare = undefined;
});

test('the page of the story, with the args and globals that are on', () => {
  at(`${BASE}?path=/story/button--primary&args=label:Buy+now&globals=theme:dark`);
  expect(link.linkToCopy()).toBe(
    `${BASE}share/button--primary.html?args=label:Buy+now&globals=theme:dark`,
  );
});

test('as Markdown: the picture and the title, linked to the story', () => {
  at(`${BASE}?path=/story/button--primary`);
  const page = `${BASE}share/button--primary.html`;
  expect(link.markdownToCopy()).toBe(
    `${String.raw`[![Button\: Primary](${BASE}share/button--primary.png)](${page})`}\n\n${String.raw`[**Button\: Primary**](${page})`}`,
  );
});

test('a docs page has the picture of the catalog', () => {
  state.selectedId = 'button--docs';
  at(`${BASE}?path=/docs/button--docs`);
  expect(link.linkToCopy()).toBe(`${BASE}share/button--docs.html`);
  expect(link.markdownToCopy()).toContain(`${BASE}all.png`);
});

test.each([
  ['a catalog at another address', 'http://localhost:6006/?path=/story/button--primary', {}],
  ['a page of the catalog UI', `${BASE}?path=/settings/about`, { page: '/settings/about' }],
  ['a comparison', `${BASE}?path=/story/button--primary&compare=side`, { compare: 'side' }],
  ["another catalog's story", `${BASE}?path=/story/ref_a--b`, { selectedId: 'ref_a--b' }],
] as const)('%s: the address bar', (_, href, on) => {
  Object.assign(state, on);
  at(href);
  expect(link.linkToCopy()).toBe(href);
  expect(link.markdownToCopy()).toBeUndefined();
});
