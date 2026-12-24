/**
 * The hiragana keys of the on-screen keyboard, in the order of the table of fifty sounds. Kanji are
 * not offered: that needs a dictionary.
 */
import { lettersOf, type KeyboardKey, type KeyboardLayout } from './keyboardKeys';

/** `かが` reads: か becomes が, and が becomes か again. */
function pairs(text: string, also: Record<string, string> = {}): Record<string, string> {
  const change: Record<string, string> = { ...also };
  const letters = lettersOf(text);
  for (let at = 0; at + 1 < letters.length; at += 2) {
    const [plain = '', marked = ''] = letters.slice(at, at + 2);
    change[plain] = marked;
    change[marked] = plain;
  }
  return change;
}

const P_ROW = 'はぱひぴふぷへぺほぽ';
const B_ROW = 'はばひびふぶへべほぼ';
/** は with one mark changes to は with the other: ぱ to ば. */
const across = (from: string, to: string): Record<string, string> => {
  const change: Record<string, string> = {};
  const [a, b] = [lettersOf(from), lettersOf(to)];
  for (let at = 1; at < a.length; at += 2) change[a[at] ?? ''] = b[at] ?? '';
  return change;
};

const VOICED = pairs(
  `かがきぎくぐけげこごさざしじすずせぜそぞただちぢつづてでとど${B_ROW}うゔ`,
  across(P_ROW, B_ROW),
);
const HALF_VOICED = pairs(P_ROW, across(B_ROW, P_ROW));
const SMALL = pairs('あぁいぃうぅえぇおぉつっやゃゆゅよょわゎ');

const row = (keys: string): KeyboardKey[] =>
  lettersOf(keys).map((type) => (type === '　' ? '' : type));

/**
 * Hiragana. The marks are keys of their own, pressed after the letter: か, then ゛, gives が.
 */
export const kanaKeys: KeyboardLayout = {
  lang: 'ja',
  planes: {
    kana: [
      row('あかさたなはまやらわ'),
      row('いきしちにひみ　りを'),
      row('うくすつぬふむゆるん'),
      [...row('えけせてねへめ　れ'), { type: '、', name: '読点' }],
      [...row('おこそとのほもよろ'), { type: '。', name: '句点' }],
      [
        { change: VOICED, label: '゛', name: '濁点', tone: 'strong' },
        { change: HALF_VOICED, label: '゜', name: '半濁点', tone: 'strong' },
        { change: SMALL, label: '小', name: '小さい文字', tone: 'strong' },
        { type: 'ー', name: '長音' },
        { type: '　', label: '空白', span: 2 },
        { act: 'backspace', span: 1.5 },
        { act: 'enter', label: '確定', span: 2.5 },
      ],
    ],
  },
};
