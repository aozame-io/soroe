/** 撮る画面の書体（scripts/screenshots/fontText.ts）が、受け持つ字と調べる字を間違えない */
import { describe, expect, test } from 'bun:test';

import {
  extraSpaces,
  firstFamily,
  others,
  symbols,
  withoutLatin,
  writtenIn,
} from '../../scripts/screenshots/fontText';

const text = (nodeValue: string, nodeId: number) => ({ nodeId, nodeType: 3, nodeValue });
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
  test('文字を、書いた要素と一緒に、枠と shadow root の中まで探す。記号だけの文字は除く', () => {
    const page = element(1, {
      children: [
        element(2, { children: [text('Button', 20)] }),
        element(3, { children: [text('保存 ', 30), element(4, { children: [text('→', 40)] })] }),
        element(5, { shadowRoots: [element(6, { children: [text('مرحبا', 60)] })] }),
        element(7, { contentDocument: element(8, { children: [text('组件', 80)] }) }),
      ],
    });
    expect(writtenIn(page)).toEqual([
      { nodeId: 20, parentId: 2, text: 'Button' },
      { nodeId: 30, parentId: 3, text: '保存 ' },
      { nodeId: 60, parentId: 6, text: 'مرحبا' },
      { nodeId: 80, parentId: 8, text: '组件' },
    ]);
  });
});

test('others は、端末の書体で出てもよい字（英字・記号・続いた空白は 1 つ）を数える', () => {
  expect(others('保存する')).toBe(0);
  expect(others('カート: 1 点')).toBe(5);
  expect(others('Soroe  を\n 使う')).toBe(7);
});

test('symbols は、英数字も除いて数える', () => {
  expect(symbols('Soroe 2')).toBe(1);
  expect(symbols('↑ +28% café')).toBe(5);
});

test('firstFamily は、並びの先頭の書体を引用符なしで返す', () => {
  expect(firstFamily('"Soroe Sans", -apple-system, sans-serif')).toBe('Soroe Sans');
  expect(firstFamily('system-ui')).toBe('system-ui');
});

test('extraSpaces は、まとめた空白の残りを数える', () => {
  expect(extraSpaces('a  b\n\n c')).toBe(3);
});
