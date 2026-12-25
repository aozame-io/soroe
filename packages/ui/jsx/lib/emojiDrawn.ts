/**
 * Finds out which emoji a device draws, so that the picker shows no empty boxes: a phone from 2021
 * has no picture for an emoji of 2025. No font is shipped; the device draws the emoji.
 */
import { ALL_DRAWN, type EmojiDrawn } from './emojiList';

/** The fonts with the pictures, before whatever the page has. Also the `font-family` of the picker. */
export const EMOJI_FONT =
  '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Twemoji Mozilla", sans-serif';

const SIZE = 24;
const JOINER = '\u{200D}';
const KNOWN = '\u{1F600}';
const FLAG = ['\u{1F1EF}', '\u{1F1F5}'] as const;

type Pen = {
  fillStyle: string | object;
  font: string;
  textBaseline: string;
  clearRect: (x: number, y: number, w: number, h: number) => void;
  fillText: (text: string, x: number, y: number) => void;
  getImageData: (x: number, y: number, w: number, h: number) => { data: Iterable<number> };
  measureText: (text: string) => { width: number };
};

function inks(pen: Pen, text: string, color: string): number[] {
  pen.clearRect(0, 0, SIZE * 2, SIZE);
  pen.fillStyle = color;
  pen.fillText(text, 0, 2);
  return [...pen.getImageData(0, 0, SIZE * 2, SIZE).data];
}

/** A picture has its own colors: it looks the same in black and in white. An empty box does not. */
function isPicture(pen: Pen, emoji: string): boolean {
  const black = inks(pen, emoji, '#000');
  const white = inks(pen, emoji, '#fff');
  return (
    black.some((part, i) => i % 4 === 3 && part > 0) && black.every((part, i) => part === white[i])
  );
}

/** Emoji that are joined to one are as wide as one; a device without the picture draws each part. */
const isJoined = (pen: Pen, emoji: string): boolean =>
  pen.measureText(emoji).width < pen.measureText(KNOWN).width * 1.5;

/**
 * What the device draws, from one emoji of each version (`probes`: `<letter><emoji>` with spaces between).
 * Where it cannot be found out (no canvas, a browser that blurs what a canvas reads, no emoji font
 * at all), everything counts as drawn.
 */
export function emojiDrawn(probes: string, pen: Pen | null | undefined): EmojiDrawn {
  if (pen === null || pen === undefined) return ALL_DRAWN;
  try {
    pen.font = `${String(SIZE - 8)}px ${EMOJI_FONT}`;
    pen.textBaseline = 'top';
    if (!isPicture(pen, KNOWN)) return ALL_DRAWN;
    const versions = new Set<string>();
    probes.split(' ').forEach((probe) => {
      const emoji = probe.slice(1);
      if (emoji.includes(JOINER) ? isJoined(pen, emoji) : isPicture(pen, emoji))
        versions.add(probe.charAt(0));
    });
    const letters = FLAG.map((letter) => pen.measureText(letter).width);
    const apart = (letters[0] ?? 0) + (letters[1] ?? 0);
    return { versions, flags: pen.measureText(FLAG.join('')).width < apart * 0.75 };
  } catch {
    return ALL_DRAWN;
  }
}

let found: { probes: string; drawn: EmojiDrawn } | undefined;

/** The same for the page, found out once. */
export function emojiDrawnHere(probes: string): EmojiDrawn {
  if (found?.probes === probes) return found.drawn;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE * 2;
  canvas.height = SIZE;
  let pen: Pen | null = null;
  try {
    pen = canvas.getContext('2d', { willReadFrequently: true });
  } catch {
    // No canvas here
  }
  found = { probes, drawn: emojiDrawn(probes, pen) };
  return found.drawn;
}
