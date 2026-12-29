/** 撮る画面の書体（scripts/screenshots/fontText.ts）が、受け持つ字と調べる字を間違えない */
import { describe, expect, test } from 'bun:test';

import { others, withoutLatin, writtenIn } from '../../scripts/screenshots/fontText';

const text = (nodeValue: string) => ({ nodeId: 0, nodeType: 3, nodeValue });
const element = (nodeId: number, inside: object = {}) => ({
  nodeId,
  nodeType: 1,
  nodeValue: '',
  ...inside,
});

describe('withoutLatin', () => {
  test('英字と記号は、画面の英字の書体に任せる', () => {
    expect(withoutLatin('U+20-7E, U+2013, U+3000-3002, U+4E00')).toBe('U+3000-3002, U+4E00');
    expect(withoutLatin('U+0000-00FF, U+2190')).toBe('');
  });

  test('アラビア語は残す', () => {
    expect(withoutLatin('U+0600-06FF, U+200C-200E')).toBe('U+0600-06FF');
  });
});

describe('writtenIn', () => {
  test('日本語・中国語・アラビア語を直に書いた要素だけを、枠と shadow root の中まで探す', () => {
    const page = element(1, {
      children: [
        element(2, { children: [text('Button')] }),
        element(3, { children: [text('保存 '), element(4, { children: [text('Save')] })] }),
        element(5, { shadowRoots: [element(6, { children: [text('مرحبا')] })] }),
        element(7, { contentDocument: element(8, { children: [text('组件')] }) }),
      ],
    });
    expect(writtenIn(page)).toEqual([
      { nodeId: 3, text: '保存 ', all: '保存 Save' },
      { nodeId: 6, text: 'مرحبا', all: 'مرحبا' },
      { nodeId: 8, text: '组件', all: '组件' },
    ]);
  });
});

test('others は、端末の書体で出てもよい字（英字・記号・続いた空白は 1 つ）を数える', () => {
  expect(others('保存する')).toBe(0);
  expect(others('カート: 1 点')).toBe(5);
  expect(others('Soroe  を\n 使う')).toBe(7);
});
