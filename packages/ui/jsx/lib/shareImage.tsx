/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import { SHARE_ACCENTS, SHARE_COLORS } from './shareColors';
import { fitText, linesOf, type Step } from './shareText';

/** The size nearly all sites ask for. */
const WIDTH = 1200;
const HEIGHT = 630;
const EDGE = 72;
const GAP = 56;
const PICTURE = 500;
/** The line above the title with the room below it, and the name of the site with the room above it. */
const HEAD = 42;
const FOOT = 68;
const TITLE_STEPS: readonly [Step, ...Step[]] = [
  { size: 84, lines: 2 },
  { size: 72, lines: 2 },
  { size: 60, lines: 3 },
  { size: 52, lines: 3 },
  { size: 44, lines: 3 },
];
const TITLE_LINE = 1.2;
const TEXT_LINE = 1.45;
const TEXT_GAP = 24;

export type ShareImageProps = {
  /** What the page is called. A long one is written smaller, and cut when it is still too long. */
  title: string;
  /** A sentence below it, for up to three lines. */
  description?: string;
  /** The name of the site or the app, at the bottom. */
  siteName?: string;
  /** Its sign before the name, about 44 pixels high: an `<img>` with a width and a height. React and Preact take an `<svg>` too. */
  logo?: ReactNode;
  /** A picture on the right: a whole address, or the file itself as a `data:` address. */
  picture?: string;
  /** `cover` fills the box and cuts the edges, `contain` shows all of the picture. */
  fit?: 'cover' | 'contain';
  theme?: 'light' | 'dark';
  /** Your own color for the line above the title: `#0a7d55`. */
  accent?: string;
  /** The typeface, where the page or the program that draws has one of yours: `Inter`. */
  font?: string;
};

/**
 * The picture that goes with a shared link, 1200 by 630 pixels. It is drawn with styles that a program
 * without a browser knows too, such as satori and `next/og`: they make the PNG, or a browser takes a
 * picture of it.
 */
export function ShareImage({
  title,
  description = '',
  siteName,
  logo,
  picture,
  fit = 'cover',
  theme = 'light',
  accent = SHARE_ACCENTS[theme],
  font = 'Soroe Sans, sans-serif',
}: ShareImageProps) {
  const colors = SHARE_COLORS[theme];
  const width = WIDTH - 2 * EDGE - (picture === undefined ? 0 : PICTURE + GAP);
  const hasFoot = siteName !== undefined || logo !== undefined;
  const head = fitText(title, width, TITLE_STEPS);
  // What the title leaves
  const room =
    HEIGHT -
    2 * EDGE -
    HEAD -
    (hasFoot ? FOOT : 0) -
    TEXT_GAP -
    linesOf(head.text, width / head.size) * head.size * TITLE_LINE;
  const step = (size: number): Step => ({
    size,
    lines: Math.min(3, Math.floor(room / (size * TEXT_LINE))),
  });
  const text = fitText(description, width, [step(32), step(28)]);
  return (
    <div
      style={{
        display: 'flex',
        boxSizing: 'border-box',
        alignItems: 'stretch',
        justifyContent: 'space-between',
        width: `${String(WIDTH)}px`,
        height: `${String(HEIGHT)}px`,
        padding: `${String(EDGE)}px`,
        overflow: 'hidden',
        fontFamily: font,
        color: colors.text,
        backgroundColor: colors.bg,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          width: `${String(width)}px`,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              display: 'flex',
              width: '72px',
              height: '10px',
              marginBottom: '32px',
              backgroundColor: accent,
              borderRadius: '5px',
            }}
          />
          <div
            style={{
              display: 'block',
              fontSize: `${String(head.size)}px`,
              fontWeight: 600,
              lineHeight: TITLE_LINE,
              letterSpacing: '-0.01em',
              wordBreak: 'break-word',
            }}
          >
            {head.text}
          </div>
          {text.text === '' ? null : (
            <div
              style={{
                display: 'block',
                marginTop: `${String(TEXT_GAP)}px`,
                fontSize: `${String(text.size)}px`,
                lineHeight: TEXT_LINE,
                color: colors.muted,
                wordBreak: 'break-word',
              }}
            >
              {text.text}
            </div>
          )}
        </div>
        {hasFoot ? (
          <div style={{ display: 'flex', alignItems: 'center', fontSize: '30px', fontWeight: 600 }}>
            {logo === undefined ? null : (
              <div style={{ display: 'flex', marginRight: '16px' }}>{logo}</div>
            )}
            {siteName === undefined ? null : <div style={{ display: 'block' }}>{siteName}</div>}
          </div>
        ) : null}
      </div>
      {picture === undefined ? null : (
        <div
          style={{
            display: 'flex',
            boxSizing: 'border-box',
            width: `${String(PICTURE)}px`,
            height: `${String(HEIGHT - 2 * EDGE)}px`,
            overflow: 'hidden',
            backgroundColor: colors.surface,
            border: `2px solid ${colors.border}`,
            borderRadius: '24px',
          }}
        >
          <img
            src={picture}
            alt=""
            width={PICTURE - 4}
            height={HEIGHT - 2 * EDGE - 4}
            style={{ objectFit: fit }}
          />
        </div>
      )}
    </div>
  );
}
