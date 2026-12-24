/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useRef } from '#jsx';

import { cx } from '../../src/dom';
import { lookOf, type LookProps } from '../look';
import { useWords } from './context';
import { lineAt, type LyricLine } from './lyrics';

import s from './lyricsView.module.css';

export type LyricsProps = LookProps & {
  /** The lines with their times: what `parseLyrics` reads from an `.lrc` file. */
  lines: readonly LyricLine[];
  /** Where the track is, in seconds. */
  time: number;
  /** With it, a line can be pressed to go to its time. */
  onSeek?: (time: number) => void;
  /** Its name for screen readers. Left out, `Lyrics` in the language of the app. */
  label?: string;
};

/**
 * The words of a song. The line that is sung is bright and stays in the middle, and the others are
 * dim. While the pointer or the focus is in it, it does not move by itself, so that it can be read.
 */
export function Lyrics({ lines, time, onSeek, label, ...look }: LyricsProps) {
  const words = useWords();
  const boxRef = useRef<HTMLDivElement>(null);
  const now = lineAt(lines, time);

  useEffect(() => {
    const box = boxRef.current;
    const line = box?.querySelector<HTMLElement>('[aria-current="true"]');
    if (box === null || line === null || line === undefined) return;
    if (box.matches(':hover') || box.contains(document.activeElement)) return;
    // Only this box moves, never the page: `scrollIntoView` would move both
    const top = line.offsetTop - box.offsetTop - (box.clientHeight - line.offsetHeight) / 2;
    box.scrollTo({ top, behavior: 'auto' });
  }, [now]);

  return (
    <div
      {...lookOf(s['lyrics'], look)}
      ref={boxRef}
      role="group"
      aria-label={label ?? words.lyrics}
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- スクロールする枠は、キーボードでも動かせるようにする（WCAG 2.1.1）
      tabIndex={0}
    >
      {lines.map((line, i) => {
        const state = cx(s['line'], i === now && s['is-current']);
        const current = i === now ? 'true' : undefined;
        const key = `${String(line.time)} ${String(i)}`;
        // A pause in the song has no words, and so nothing to press
        return onSeek === undefined || line.text === '' ? (
          <p key={key} className={state} aria-current={current}>
            {line.text}
          </p>
        ) : (
          <button
            key={key}
            type="button"
            className={state}
            aria-current={current}
            onClick={() => onSeek(line.time)}
          >
            {line.text}
          </button>
        );
      })}
    </div>
  );
}
