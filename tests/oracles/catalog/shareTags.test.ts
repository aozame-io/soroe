/** What a page says about itself (`shareTagsHtml`, `shareMarkdown`), and the words in its picture. */
import { expect } from 'bun:test';

import { array, constantFrom, integer, record, string } from 'fast-check';

import { fitText, linesOf } from '../../../packages/ui/jsx/shareText';
import { shareMarkdown, shareTagsHtml } from '../../../packages/ui/src/shareTags';
import { setupDom } from '../../dom';
import { oracle } from '../oracle';

setupDom();

const PIECES = ['"', "'", '<', '>', '&', '&quot;', '&amp', '</script>', '-->', '[', ']', '(', ')'];
const texts = array(constantFrom(...PIECES, '*', '_', '\\', '`', ' ', 'a', '豆', '👍', '、', '…'), {
  maxLength: 14,
}).map((pieces) => pieces.join(''));

oracle({
  law: 'for every title and description, a site reads from the HTML what the page has said',
  authority:
    'packages/ui/src/shareTags.ts and shareText.ts: shareTagsHtml gives the same elements as text',
  inputs: record({ title: texts, description: texts }),
  edges: [
    { title: '"><script>x</script>', description: '&lt;b&gt;' },
    { title: 'a\nb', description: "it's" },
  ],
  check: async ({ title, description }) => {
    const head = document.createElement('div');
    head.innerHTML = shareTagsHtml({ title, description, url: 'https://a.example/' });
    const said = (name: string): string | undefined =>
      head.querySelector(`meta[property="${name}"]`)?.getAttribute('content') ?? undefined;
    expect(said('og:title')).toBe(title === '' ? undefined : title);
    expect(said('og:description')).toBe(description === '' ? undefined : description);
    expect(head.querySelectorAll(':not(meta)')).toHaveLength(0);
  },
});

oracle({
  law: 'for every title, the Markdown is one link to the page and nothing else',
  authority:
    'packages/ui/src/shareTags.ts and shareText.ts: signs of Markdown in a title do nothing',
  inputs: texts.map((text) => `x${text}x`),
  edges: ['x](https://b.example)x', 'x**x', 'x<img src=y>x', 'x&copy;x'],
  check: async (title) => {
    const box = document.createElement('div');
    box.innerHTML = Bun.markdown.html(shareMarkdown({ title, url: 'https://a.example/(1)' }));
    expect(box.querySelectorAll('*')).toHaveLength(3); // p > a > strong
    expect(box.querySelector('a')?.getAttribute('href')).toBe('https://a.example/%281%29');
    expect(box.textContent.trim()).toBe(title.replaceAll(/\s+/gu, ' '));
  },
});

oracle({
  law: 'for every text and box, the words take no more lines than there are, and only the end is missing',
  authority:
    'packages/ui/src/shareTags.ts and shareText.ts: a long title is written smaller, and cut at last',
  inputs: record({
    text: string({ maxLength: 200 }),
    extra: texts,
    width: integer({ min: 200, max: 1100 }),
  }),
  edges: [
    { text: '', extra: '', width: 200 },
    { text: 'W'.repeat(400), extra: '', width: 200 },
    { text: '豆。'.repeat(200), extra: '', width: 1056 },
  ],
  check: async ({ text, extra, width }) => {
    const whole = (text + extra).trim().replaceAll(/\s+/gu, ' ');
    const steps = [
      { size: 72, lines: 2 },
      { size: 44, lines: 3 },
    ] as const;
    const fitted = fitText(text + extra, width, [...steps]);
    const lines = steps.find(({ size }) => size === fitted.size)?.lines ?? 0;
    expect(linesOf(fitted.text, width / fitted.size)).toBeLessThanOrEqual(lines);
    if (fitted.text !== whole) {
      expect(fitted.text).toEndWith('…');
      expect(whole).toStartWith(fitted.text.slice(0, -1));
    }
  },
});
