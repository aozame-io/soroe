/** Code 128 (ISO/IEC 15417): any ASCII text, with three sets of characters to write it in. */

/** The widths of the bars and gaps of each value, and of the end. */
const WIDTHS = (
  '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 ' +
  '122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 ' +
  '322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 ' +
  '112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 ' +
  '331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 ' +
  '112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 ' +
  '124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 ' +
  '411311 113141 114131 311141 411131 211412 211214 211232 2331112'
).split(' ');

/** A holds control characters and capitals, B capitals and small letters, C two digits in one. */
type SetName = 'A' | 'B' | 'C';
const SETS: readonly SetName[] = ['C', 'B', 'A'];
const START: Record<SetName, number> = { A: 103, B: 104, C: 105 };
const SWITCH: Record<SetName, number> = { A: 101, B: 100, C: 99 };
const END = 106;

/** What stands at the place, written in the set. `undefined` where the set does not have it. */
function valueAt(text: string, at: number, set: SetName): number | undefined {
  if (set === 'C') {
    const pair = text.slice(at, at + 2);
    return /^\d\d$/u.test(pair) ? Number(pair) : undefined;
  }
  const code = text.codePointAt(at) ?? 0;
  if (set === 'A') return code < 32 ? code + 64 : code < 96 ? code - 32 : undefined;
  return code < 32 ? undefined : code - 32;
}

/** The shortest way to write the rest of the text, when it goes on in this set. */
type Way = { values: readonly number[]; next: SetName };

/** The values between the start and the sum, and the set they start in: as few as there can be. */
function shortest(text: string): { set: SetName; values: number[] } {
  // From the end: how many values the rest takes in each set, and in which set it goes on
  const lengths = Array.from({ length: text.length + 1 }, () => ({ A: 0, B: 0, C: 0 }));
  const ways = Array.from({ length: text.length }, (): Partial<Record<SetName, Way>> => ({}));
  // oxlint-disable-next-line no-restricted-syntax -- from the end: every place builds on the ones after it
  for (let at = text.length - 1; at >= 0; at -= 1) {
    SETS.forEach((set) => {
      const value = valueAt(text, at, set);
      const rest = lengths[at + (set === 'C' ? 2 : 1)];
      const here = lengths[at];
      if (here === undefined) return;
      here[set] = Infinity;
      if (value === undefined || rest === undefined) return;
      SETS.forEach((next) => {
        const isSame = next === set || at + (set === 'C' ? 2 : 1) >= text.length;
        const length = rest[next] + (isSame ? 1 : 2);
        if (length >= here[set]) return;
        here[set] = length;
        const way = ways[at];
        if (way) way[set] = { values: isSame ? [value] : [value, SWITCH[next]], next };
      });
    });
  }
  const first = lengths[0] ?? { A: 0, B: 0, C: 0 };
  const start = SETS.reduce((best, set) => (first[set] < first[best] ? set : best), 'B');
  const values: number[] = [];
  // oxlint-disable-next-line no-restricted-syntax -- how far a step goes, one letter or two, is in the way itself
  for (let at = 0, set = start; at < text.length;) {
    const way = ways[at]?.[set];
    if (way === undefined) break;
    values.push(...way.values);
    at += set === 'C' ? 2 : 1;
    set = way.next;
  }
  return { set: start, values };
}

/** The bars of an ASCII text as widths: a bar, a gap, a bar… */
export function code128Widths(text: string): string {
  const { set, values } = shortest(text);
  const start = START[set];
  const sum = values.reduce((total, value, i) => total + value * (i + 1), start) % 103;
  return [start, ...values, sum, END].map((value) => WIDTHS[value] ?? '').join('');
}
