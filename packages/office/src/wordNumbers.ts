/** The numbers and bullets in front of the paragraphs of a Word file, which the file only describes. */
import { paragraphOf } from './wordStyles';
import { elements, inside, numberOf, type XmlNode } from './xml';

const ROMAN = [
  [1000, 'm'],
  [900, 'cm'],
  [500, 'd'],
  [400, 'cd'],
  [100, 'c'],
  [90, 'xc'],
  [50, 'l'],
  [40, 'xl'],
  [10, 'x'],
  [9, 'ix'],
  [5, 'v'],
  [4, 'iv'],
  [1, 'i'],
] as const;

function roman(number: number): string {
  if (number > 5000) return String(number);
  let [left, text] = [number, ''];
  ROMAN.forEach(([size, letters]) => {
    // oxlint-disable-next-line no-restricted-syntax -- each round depends on what is left
    while (left >= size) {
      text += letters;
      left -= size;
    }
  });
  return text;
}

/** a to z, then aa to zz, as Word goes on. */
const letter = (number: number): string =>
  String.fromCodePoint(97 + ((number - 1) % 26)).repeat(Math.min(Math.ceil(number / 26), 10));

const KANJI = '〇一二三四五六七八九';

/** 21 as 二十一. */
function kanji(number: number): string {
  if (number === 0) return '〇';
  if (number > 9999) return String(number);
  return String(number)
    .split('')
    .map((digit, at, all) => {
      const unit = ['', '十', '百', '千'][all.length - 1 - at] ?? '';
      if (digit === '0') return '';
      return digit === '1' && unit !== '' ? unit : `${KANJI[Number(digit)]}${unit}`;
    })
    .join('');
}

const wide = (text: string): string =>
  text.replaceAll(/\d/gu, (digit) => String.fromCodePoint(0xff_10 + Number(digit)));

/** One of a row of signs, and the plain number past its end. */
const from =
  (signs: string) =>
  (number: number): string =>
    signs.at(number - 1) ?? String(number);

const AIUEO = from(
  'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン',
);
const IROHA = from(
  'イロハニホヘトチリヌルヲワカヨタレソツネナラムウヰノオクヤマケフコエテアサキユメミシヱヒモセスン',
);
const CIRCLED = from(
  '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳㉑㉒㉓㉔㉕㉖㉗㉘㉙㉚㉛㉜㉝㉞㉟㊱㊲㊳㊴㊵㊶㊷㊸㊹㊺㊻㊼㊽㊾㊿',
);
const digitsOf = (number: number): string =>
  String(number)
    .split('')
    .map((digit) => KANJI[Number(digit)])
    .join('');

const WAYS: Readonly<Record<string, (number: number) => string>> = {
  lowerRoman: roman,
  upperRoman: (number) => roman(number).toUpperCase(),
  lowerLetter: letter,
  upperLetter: (number) => letter(number).toUpperCase(),
  decimalZero: (number) => String(number).padStart(2, '0'),
  decimalFullWidth: (number) => wide(String(number)),
  decimalFullWidth2: (number) => wide(String(number)),
  decimalEnclosedCircle: CIRCLED,
  decimalEnclosedCircleChinese: CIRCLED,
  aiueo: AIUEO,
  aiueoFullWidth: AIUEO,
  iroha: IROHA,
  irohaFullWidth: IROHA,
  japaneseCounting: kanji,
  japaneseDigitalTenThousand: digitsOf,
  ideographDigital: digitsOf,
  chineseCounting: kanji,
  chineseCountingThousand: kanji,
  taiwaneseCountingThousand: kanji,
  ideographTraditional: from('甲乙丙丁戊己庚辛壬癸'),
  ideographZodiac: from('子丑寅卯辰巳午未申酉戌亥'),
  none: () => '',
};

/** A number the way a list writes it. */
export const written = (number: number, way: string): string =>
  number < 1 ? String(number) : (WAYS[way]?.(number) ?? String(number));

/** Signs of the fonts Symbol and Wingdings, which stand at places of their own, as signs every font has. */
const SIGNS: Readonly<Record<number, string>> = {
  0x6e: '■',
  0x6c: '●',
  0x6f: '□',
  0x71: '❑',
  0x75: '◆',
  0x76: '❖',
  0xa7: '▪',
  0xa8: '□',
  0xd8: '➢',
  0xe0: '→',
  0xfc: '✓',
  0xfe: '☑',
};

const SIGN_FONTS = /^(?:symbol|wingdings)/iu;

/**
 * The signs in a text of such a font. Word writes them at places of their own; other programs write the
 * letter at the same place, and only the name of the font says that it is a sign.
 */
export function signOf(text: string, font = ''): string {
  const signs = SIGN_FONTS.test(font)
    ? text.replaceAll(/[!-\u00FF]/gu, (sign) =>
        String.fromCodePoint((sign.codePointAt(0) ?? 0) + 0xf0_00),
      )
    : text;
  return signs.replaceAll(
    /[\uF000-\uF0FF]/gu,
    (sign) => SIGNS[(sign.codePointAt(0) ?? 0) - 0xf0_00] ?? '•',
  );
}

type Level = {
  start: number;
  way: string;
  text: string;
  font: string | undefined;
  indent: number | undefined;
};
type List = { counts: string; levels: Map<number, Level>; starts: Map<number, number> };

/** Word has nine levels. More in a file, copied into each of its lists, would fill the memory. */
const LEVELS = 9;
/** Longer than any mark, which can stand in front of thousands of paragraphs. */
const LONGEST_MARK = 100;

const startIn = (node: XmlNode | undefined): number | undefined => {
  const start = numberOf(node?.attrs['val']);
  return start === undefined ? undefined : Math.min(Math.max(Math.round(start), 0), 1_000_000);
};
const levelOf = (node: XmlNode): Level => ({
  start: startIn(inside(node, 'start')) ?? 1,
  way: inside(node, 'numFmt')?.attrs['val'] ?? 'decimal',
  text: (inside(node, 'lvlText')?.attrs['val'] ?? '').slice(0, LONGEST_MARK),
  font: inside(node, 'rPr', 'rFonts')?.attrs['ascii'],
  indent: paragraphOf(inside(node, 'pPr')).indent,
});
const levelsOf = (node: XmlNode | undefined): Map<number, Level> =>
  new Map(
    elements(node, 'lvl')
      .slice(0, LEVELS)
      .map((level) => [numberOf(level.attrs['ilvl']) ?? 0, levelOf(level)]),
  );

export type Numbers = {
  /** The mark of the next paragraph of a list, counted on from those before it. */
  next: (list: string, level: number) => { mark: string; indent: number | undefined } | undefined;
};

export function numbersOf(numbering: XmlNode | undefined): Numbers {
  const kinds = new Map(
    elements(numbering, 'abstractNum').map((node) => [node.attrs['abstractNumId'], levelsOf(node)]),
  );
  const lists = new Map(
    elements(numbering, 'num').map((node): [string | undefined, List] => {
      const kind = inside(node, 'abstractNumId')?.attrs['val'] ?? '';
      const levels = new Map(kinds.get(kind));
      const starts = new Map<number, number>();
      elements(node, 'lvlOverride')
        .slice(0, LEVELS)
        .forEach((over) => {
          const level = numberOf(over.attrs['ilvl']) ?? 0;
          const own = inside(over, 'lvl');
          if (own !== undefined) levels.set(level, levelOf(own));
          const start = startIn(inside(over, 'startOverride'));
          if (start !== undefined) starts.set(level, start);
        });
      return [node.attrs['numId'], { counts: kind, levels, starts }];
    }),
  );
  /** Lists of one kind count on together, until one of them says where it starts. */
  const counted = new Map<string, Map<number, number>>();
  const begun = new Set<string>();

  return {
    next(id, level) {
      const list = lists.get(id);
      const own = list?.levels.get(level);
      if (list === undefined || own === undefined) return undefined;
      const counts = counted.get(list.counts) ?? new Map<number, number>();
      counted.set(list.counts, counts);
      if (!begun.has(id)) {
        begun.add(id);
        list.starts.forEach((start, at) => {
          counts.set(at, start - 1);
        });
      }
      const startOf = (at: number): number => list.levels.get(at)?.start ?? 1;
      counts.set(level, (counts.get(level) ?? own.start - 1) + 1);
      // What is deeper begins again
      [...counts.keys()].forEach((at) => {
        if (at > level) counts.delete(at);
      });
      if (own.way === 'bullet') return { mark: signOf(own.text, own.font), indent: own.indent };
      const mark = own.text.replaceAll(/%([1-9])/gu, (_, digit: string) => {
        const at = Number(digit) - 1;
        return written(counts.get(at) ?? startOf(at), list.levels.get(at)?.way ?? 'decimal');
      });
      return { mark, indent: own.indent };
    },
  };
}
