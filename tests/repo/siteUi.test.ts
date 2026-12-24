/** Soroe UI のガイド（docs/ui/）の、動く見本と props の表（site/ui/）。見本そのものは `mise run test:docs` が確かめる */
import { describe, expect, test } from 'bun:test';

import { exampleKey, withUi } from '../../site/ui/markdown';
import { describeUi, type Described } from '../../site/ui/props';

const token = (type: string, info: string, content = '') => ({ type, info, content });
const html = (content: string) => token('html_block', '', content);

const BUTTON: Described = {
  name: 'Button',
  element: 'button',
  props: [
    {
      name: 'tone',
      type: "'primary' | Array<string>",
      required: true,
      fallback: "'plain'",
      description: 'Not in the `translations` <yet>.',
    },
  ],
};
const described = () => new Map([['Button', BUTTON]]);

describe('動く見本', () => {
  test('live の付いたコードの上にだけ出し、コードは残す', () => {
    const live = token('fence', 'tsx file=src/Save.tsx live=320');
    const plain = token('fence', 'tsx file=src/Other.tsx');
    expect(withUi('ui/forms.md', [live, plain], described, html)).toEqual([
      html('<UiExample show="ui-forms-Save" :height="320" />\n'),
      live,
      plain,
    ]);
  });

  test('訳のページは、原文のページの見本を出す', () => {
    const live = token('fence', 'tsx file=src/Save.tsx live');
    const [example] = withUi('ja/ui/forms.md', [live], described, html);
    expect(example?.content).toContain(`show="${exampleKey('ui/forms.md', 'src/Save.tsx')}"`);
  });
});

describe('props の表', () => {
  const table = (page: string, names: string) =>
    withUi(page, [html(`<!-- props: ${names} -->\n`)], described, html)
      .map(({ content }) => content)
      .join('');

  test('型と説明の記号を HTML として読ませない', () => {
    const shown = table('ui/index.md', 'Button');
    expect(shown).toContain("<code>'primary' | Array&lt;string&gt;");
    expect(shown).toContain('Not in the <code>translations</code> &lt;yet&gt;.');
    expect(shown).toContain('v-pre');
  });

  test('訳の無い説明は、英語だと分かる形で出す', () => {
    expect(table('ja/ui/index.md', 'Button')).toContain('<td lang="en">');
    expect(table('ui/index.md', 'Button')).not.toContain('lang="en"');
  });

  test('無い部品の名前は、ページの名前を付けて落とす', () => {
    expect(() => table('ui/index.md', 'Buton')).toThrow('docs/ui/index.md: Buton');
  });

  test('ふつうのコメントはそのまま', () => {
    const comment = html('<!-- props are great -->\n');
    expect(withUi('ui/index.md', [comment], described, html)).toEqual([comment]);
  });
});

test('部品のソースから、型・必須・既定値・説明を読む', () => {
  const found = describeUi();
  expect(found.get('Button')?.element).toBe('button');
  const heading = found.get('Heading')?.props.find(({ name }) => name === 'level');
  expect(heading).toMatchObject({ required: true });
  expect(heading?.description).not.toBe('');
  const tone = found.get('Button')?.props.find(({ name }) => name === 'tone');
  expect(tone?.type).toContain("'primary'");
  expect(tone?.fallback).toBeDefined();
  // 全部の部品の型を読む。空いたマシンで 3 秒かかり、部品が増えるほど延びる
}, 20_000);
