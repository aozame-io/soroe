/** The words of a song with their times, as `.lrc` files write them: `[01:05.20]A line`. */

export type LyricLine = {
  /** When the line begins, in seconds. */
  time: number;
  text: string;
};

const STAMP = /\[(?<minutes>\d{1,3}):(?<seconds>\d{1,2}(?:[.:]\d{1,3})?)\]/gu;

/**
 * Reads the text of an `.lrc` file. A line may have several times, for words that come again. Lines
 * about the file (`[ar:…]`, `[offset:…]`) and lines without a time are left out. The result is in
 * the order of the times.
 */
export function parseLyrics(lrc: string): LyricLine[] {
  const lines: LyricLine[] = [];
  lrc.split(/\r?\n/u).forEach((row) => {
    const stamps = [...row.matchAll(STAMP)];
    const last = stamps.at(-1);
    if (last === undefined) return;
    const text = row.slice(last.index + last[0].length).trim();
    stamps.forEach((stamp) => {
      const minutes = Number(stamp.groups?.['minutes']);
      const seconds = Number(stamp.groups?.['seconds']?.replace(':', '.'));
      lines.push({ time: minutes * 60 + seconds, text });
    });
  });
  return lines.toSorted((a, b) => a.time - b.time);
}

/** Which line is sung at a time: the last one that has begun. Before the first one, -1. */
export function lineAt(lines: readonly LyricLine[], time: number): number {
  let low = 0;
  let high = lines.length;
  // oxlint-disable-next-line no-restricted-syntax -- halves the range each time: runs while the music plays
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if ((lines[middle]?.time ?? Infinity) <= time) low = middle + 1;
    else high = middle;
  }
  return low - 1;
}
