/** The text of a message, as `ChatText` splits it into links and mentions. */
import { expect } from 'bun:test';

import { array, constantFrom, record, string } from 'fast-check';

import { textPartsOf } from '../../../packages/ui/jsx/lib/chatTextParts';
import { oracle } from '../oracle';

const NAMES = ['Ada', 'Ada Lovelace', 'Adam', '葵', 'every(one)', ''];
/** Pieces that meet at the places where a link or a name begins and ends. */
const PIECES = [
  'https://example.com/a',
  'http://例え.jp/道',
  'https://',
  'mailto:x',
  '@',
  '＠',
  ...NAMES,
  ' ',
  '\n',
  '.',
  ')',
  '(',
  '。',
  'さん',
  'x',
  '👍',
];
const texts = array(constantFrom(...PIECES), { maxLength: 12 }).map((pieces) => pieces.join(''));

oracle({
  law: 'for every text and all names, the parts are the text again, letter by letter',
  authority: 'docs/ui/components/messaging.md: ChatText draws the text of a message',
  inputs: record({ text: texts, names: array(constantFrom(...NAMES)) }),
  edges: [
    { text: '', names: [] },
    { text: '@Ada', names: ['Ada', 'Ada'] },
    { text: 'https://example.com/@Ada', names: ['Ada'] },
    { text: '@Ada@Ada', names: ['Ada'] },
  ],
  check: async ({ text, names }) => {
    const parts = textPartsOf(text, names);
    expect(parts.map((part) => part.text).join('')).toBe(text);
    expect(parts.filter((part) => part.text === '')).toEqual([]);
  },
});

oracle({
  law: 'for every text, a link has an http or https address, and a mention one of the names after its sign',
  authority: 'docs/ui/components/messaging.md: only http:// and https:// addresses become links',
  inputs: record({ text: texts, names: array(constantFrom(...NAMES)) }),
  edges: [
    { text: ['java', 'script:alert(1)//https://a.b'].join(''), names: [] },
    { text: 'HTTPS://EXAMPLE.COM', names: [] },
  ],
  check: async ({ text, names }) => {
    for (const part of textPartsOf(text, names)) {
      if (part.kind === 'link') expect(['http:', 'https:']).toContain(new URL(part.text).protocol);
      if (part.kind === 'mention') {
        expect(names).toContain(part.name);
        expect(['@', '＠']).toContain(part.text.slice(0, 1));
        expect(part.text.slice(1)).toBe(part.name);
      }
    }
  },
});

oracle({
  law: 'for every text without @ and without an address, nothing stands out',
  authority: 'docs/ui/components/messaging.md: links, and the names after an @',
  inputs: string().map((text) => text.replaceAll(/[@＠]|:\/\//gu, '')),
  edges: ['Ada', 'example.com', 'http:/a'],
  check: async (text) => {
    expect(textPartsOf(text, NAMES)).toEqual(text === '' ? [] : [{ kind: 'text', text }]);
  },
});
