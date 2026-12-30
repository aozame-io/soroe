/** The text of Markdown and MDX pages, as the sidebar's search reads it. */
import { describe, expect, test } from 'bun:test';

import { descriptionText, htmlText, pageSections } from '../../src/shared/search/pageText';

const text = (source: string, mdx = true): string =>
  pageSections(source, mdx)
    .map((s) => `[${s.heading}] ${s.text}`.trim())
    .join('\n');

describe('page text', () => {
  test('sections by heading, without the Markdown signs', () => {
    expect(
      text(
        '---\ntitle: Secret\n---\nIntro\n\n---\n\n> Quote\n\n# One `two` *three*\n\nA **bold** [link](https://x.dev/hidden).\n\n## Next\n\n- a\n- b\n\n| h | i |\n| - | - |\n| 1 | 2 |\n',
        false,
      ),
    ).toBe('[] Intro Quote\n[One two three] A bold link.\n[Next] a b h i 1 2');
  });

  test('MDX: no imports, exports, expressions or tags, but what is in them to read', () => {
    expect(
      text(`import { Meta } from '@soroe/soroe/blocks';
import {
  Button,
} from './Button';
import './style.css';

export const size = {
  big: 1,
};

{/* a note for writers */}

<Meta title="Guides/Colors" />

# Colors

<Callout title="Careful" tone={tones.warn}>
  Use <b>重要</b>な色 {'sparingly'}.
</Callout>

<h2 id="x">By hand</h2>

<Canvas of={Stories.Primary} />
`),
    ).toBe('[Colors] Careful Use 重要な色 sparingly.\n[By hand]');
  });

  test('code is text of the page, whatever is in it', () => {
    expect(
      text(
        "# Use\n\nCall `run({ a: 1 })`:\n\n```tsx\nimport { Button } from 'ui';\n<Button size={2} />\n```\n",
      ),
    ).toBe("[Use] Call run({ a: 1 }): import { Button } from 'ui'; <Button size={2} />");
  });

  test('braces in Markdown are text; comments, scripts and styles are not', () => {
    expect(
      text('Write {name}. <!-- todo -->\n\n<style>.a { color: red }</style>\n\n1 < 2', false),
    ).toBe('[] Write {name}. 1 < 2');
    // taking one out leaves another
    expect(text('a <!-<!-- x -->- b --> c', false)).toBe('[] a c');
    expect(text('a <scr<script>x</script>ipt>b</script> c', false)).toBe('[] a c');
  });

  test('letters are written one way: composed, and with full-width kana', () => {
    expect(text('ボタン ﾎﾞﾀﾝ'.normalize('NFD'), false)).toBe('[] ボタン ボタン');
  });

  test('descriptions, from Markdown and from the HTML of the index', () => {
    expect(descriptionText('Use `one` per *view*.\n\n- a\n- b')).toBe('Use one per view. a b');
    expect(descriptionText('')).toBe('');
    expect(htmlText('<p>Of <code>&lt;Button&gt;</code> &amp; co</p>\n')).toBe('Of <Button> & co');
  });
});
