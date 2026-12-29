/** `parameters.docs.translate` and the translations of an MDX page. */
import { describe, expect, spyOn, test } from 'bun:test';

import { jsx } from '../../src/client/mdx/jsx-runtime';
import { storyMessage } from '../../src/client/preview/controllerParts';
import { prepareDocsStory, renderDocs } from '../../src/client/preview/docs';
import { createDocsArgs } from '../../src/client/preview/docsArgs';
import {
  translateArgTypes,
  translator,
  type DocsText,
} from '../../src/client/preview/docsTranslate';
import { Description, Meta, Subtitle, Title } from '../../src/client/preview/mdx/blocks';
import type { CsfModule } from '../../src/story/compose';
import type { Globals } from '../../src/types';
import { cleanups, index, mdx, page, vanilla } from '../docsPage';

const meta = {
  title: 'Comp/Button',
  component: 'my-button',
  argTypes: {
    label: { description: 'Label text' },
    size: {
      description: 'How large',
      options: ['s', 'm'],
      control: { type: 'select', labels: { s: 'Small', m: 'Medium' } },
      table: { category: 'Look', subcategory: 'Space' },
    },
  },
  parameters: { docs: { subtitle: 'For actions', description: { component: 'Runs *something*' } } },
};
const mod: CsfModule = { default: meta, Primary: {}, Small: {} };

const WORDS: Record<string, string> = {
  'title comp-button Comp': '部品',
  'title comp-button Button': 'ボタン',
  'name comp-button--primary Primary': '主な操作',
  'subtitle comp-button For actions': '操作のために',
  'component comp-button Runs *something*':
    '何かを動かします。\n\n- `opens` を使う\n- **1 つ**だけ',
  'story comp-button--primary <p>First</p>': 'いちばん大事なもの',
  'arg comp-button--label Label text': 'ラベルの文字',
  'option comp-button--size--s Small': '小',
  'category comp-button--size--category Look': '見た目',
  'toc comp-button--docs On this page': 'このページの内容',
  'toc page--docs On this page': 'このページの内容',
};
const translate = ({ kind, id, text }: DocsText, context: { globals: Globals }) =>
  context.globals['locale'] === 'ja' ? WORDS[`${kind} ${id} ${text}`] : undefined;
const preview = { parameters: { docs: { translate, toc: { title: 'On this page' } } } };

const entries = {
  ...index.entries,
  'comp-button--primary': { ...index.entries['comp-button--primary'], description: '<p>First</p>' },
};
const optionsFor = (globals: Globals) => ({
  entry: {
    ...page,
    id: 'comp-button--docs',
    title: 'Comp/Button',
    importPath: './Button.stories.ts',
  },
  index: { v: 5 as const, entries },
  preview,
  renderer: vanilla,
  globals,
  container: document.createElement('div'),
  withActions: (_p: unknown, args: Record<string, unknown>) => args,
  onNavigate: () => undefined,
  mod,
});

async function docs(globals: Globals): Promise<HTMLElement> {
  const o = optionsFor(globals);
  cleanups.push(await renderDocs(o));
  return o.container;
}
const texts = (el: HTMLElement, selector: string): string[] =>
  [...el.querySelectorAll(selector)].map((e) => e.textContent);

describe('parameters.docs.translate', () => {
  test('gives the words of a docs page; what it does not know stays', async () => {
    const el = await docs({ locale: 'ja' });
    const header = el.querySelector('header');
    expect(header?.innerHTML).toContain(
      '<p>何かを動かします。</p><ul><li><code>opens</code> を使う</li><li><strong>1 つ</strong>だけ</li></ul>',
    );
    expect(header?.querySelector('h1')?.textContent).toBe('ボタン');
    expect(texts(el, 'header p').slice(0, 2)).toEqual(['部品', '操作のために']);
    expect(texts(el, 'h3')).toEqual(['主な操作', 'Small']);
    expect(el.textContent).toContain('いちばん大事なもの');
    expect(el.textContent).toContain('ラベルの文字');
    expect(el.textContent).toContain('How large');
    expect(el.textContent).not.toContain('Label text');
    expect(texts(el, 'aside h2')).toEqual(['このページの内容']);
  });

  test('without a translation the page is as it was', async () => {
    const el = await docs({ locale: 'fr' });
    expect(el.querySelector('h1')?.textContent).toBe('Button');
    expect(texts(el, 'h3')).toEqual(['Primary', 'Small']);
    expect(el.querySelector('[data-part="description"]')?.textContent).toBe('Runs *something*');
    expect(el.innerHTML).toContain('<p>First</p>');
    expect(texts(el, 'aside h2')).toEqual(['On this page']);
  });

  test('a page that fails to translate shows its own words', () => {
    const error = spyOn(console, 'error').mockImplementation(() => undefined);
    const fails = {
      docs: {
        translate: () => {
          throw new Error('no');
        },
      },
    };
    expect(translator(fails, {})({ kind: 'name', id: 'a--b', text: 'B' })).toBeUndefined();
    expect(error).toHaveBeenCalledTimes(1);
    error.mockRestore();
  });

  test('the manager hears the descriptions of the args, also when only the language changed', async () => {
    const o = { ...optionsFor({}), args: createDocsArgs() };
    const entry = entries['comp-button--primary'];
    const prepared = {
      ...prepareDocsStory({ ...o, preview: {} }, entry),
      parameters: preview.parameters,
    };
    const message = await storyMessage({ entry, prepared, args: {} }, 'argsUpdated', vanilla, {
      locale: 'ja',
    });
    expect(message).toMatchObject({
      argTypes: {
        label: { description: 'ラベルの文字' },
        size: {
          control: { type: 'select', labels: { s: '小', m: 'Medium' } },
          table: { category: '見た目', subcategory: 'Space' },
        },
      },
    });
    const { argTypes } = prepared;
    const plain = { ...prepared, parameters: {} };
    const own = await storyMessage(
      { entry, prepared: plain, args: {} },
      'argsUpdated',
      vanilla,
      {},
    );
    expect('argTypes' in own).toBe(false);
    expect(translateArgTypes(argTypes, entry.id, translator({}, {}))).toBe(argTypes);
  });

  test('reaches the doc blocks of an MDX page', async () => {
    const content = () => [
      jsx(Meta, { of: mod }),
      jsx(Title, {}),
      jsx(Subtitle, {}),
      jsx(Description, {}),
      jsx(Description, { of: mod['Primary'] }),
    ];
    const el = await mdx(content, { preview, mod, globals: { locale: 'ja' } });
    expect(el.querySelector('h1')?.textContent).toBe('ボタン');
    expect(el.textContent).toContain('操作のために');
    expect(el.parentElement?.querySelector('aside h2')?.textContent).toBe('このページの内容');
    expect(el.querySelectorAll('li')).toHaveLength(2);
  });
});

describe('the translations of an MDX page', () => {
  const english = () => jsx('p', { children: 'Hello' });
  const translations = { ja: () => jsx('p', { children: 'こんにちは' }) };
  const shown = async (globals: Globals, project: unknown = {}): Promise<string> => {
    const el = await mdx(english, { page: { translations }, globals, preview: project });
    return el.textContent;
  };

  test('are shown for the language, whatever the country', async () => {
    expect(await shown({ locale: 'ja' })).toBe('こんにちは');
    expect(await shown({ locale: 'ja-JP' })).toBe('こんにちは');
    expect(await shown({}, { parameters: { i18n: { defaultLocale: 'ja-JP' } } })).toBe(
      'こんにちは',
    );
  });
  test('else the page itself', async () => {
    expect(await shown({})).toBe('Hello');
    expect(await shown({ locale: 'zh-CN' })).toBe('Hello');
  });
});
