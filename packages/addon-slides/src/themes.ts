/**
 * The themes that come with the addon. A theme is a set of `--slide-*` variables: colors, and also the
 * fonts, the size of the text, the room around it and where it sits, so that two themes differ in more
 * than color. They are loaded only by a deck that names one of them.
 *
 * No theme brings a font file: each names fonts that devices have, with Japanese and Chinese ones among
 * them, and falls back to the catalog's font.
 */

/** Fonts that devices have. */
const SERIF =
  '"Iowan Old Style", "Palatino Linotype", Palatino, "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif CJK JP", "Noto Serif JP", "Songti SC", serif';
const MONO =
  'ui-monospace, "SF Mono", Menlo, Consolas, "BIZ UDGothic", "Osaka-Mono", "Noto Sans Mono CJK JP", monospace';
const ROUND =
  'ui-rounded, "Hiragino Maru Gothic ProN", "Arial Rounded MT Bold", "BIZ UDPGothic", "Yuanti SC", var(--soroe-font)';

export type SlideTheme = {
  /** What the text stands on. A background that is not one plain color lists the colors it runs through. */
  over: readonly string[];
  /** The colors of the text: `--slide-color`, `--slide-muted`, `--slide-accent`, `--slide-heading-color`. */
  color: string;
  muted: string;
  accent: string;
  heading?: string;
  /** `--slide-background` when it is more than the one color of `over`. */
  background?: string;
  /** The other `--slide-*` variables: fonts, sizes, room, place. */
  look?: Readonly<Record<`--slide-${string}`, string>>;
};

const WIDE = 'calc(3 * var(--soroe-space-3xl)) calc(5 * var(--soroe-space-3xl))';
const TIGHT = 'calc(1.5 * var(--soroe-space-3xl)) calc(2 * var(--soroe-space-3xl))';

export const THEMES: Readonly<Record<string, SlideTheme>> = {
  /** Ink on paper: a serif, wide margins, quiet. */
  ink: {
    over: ['#f7f3ea'],
    color: '#211e1a',
    muted: '#655c50',
    accent: '#a3271f',
    look: {
      '--slide-font': SERIF,
      '--slide-heading-weight': '600',
      '--slide-heading-tracking': '0',
      '--slide-leading': '1.7',
      '--slide-padding': WIDE,
    },
  },
  /** A blackboard: round letters, everything in the middle. */
  chalk: {
    over: ['#23392f'],
    color: '#f3f1e6',
    muted: '#b9c7b8',
    accent: '#ffd866',
    look: {
      '--slide-font': ROUND,
      '--slide-align': 'center',
      '--slide-items': 'center',
      '--slide-heading-tracking': '0.02em',
      '--slide-frame': 'var(--soroe-space-m)',
    },
  },
  /** A drawing office: fixed-width capitals inside a thin frame. */
  blueprint: {
    over: ['#12305c'],
    color: '#e8f0ff',
    muted: '#a9bfe6',
    accent: '#7fd4ff',
    look: {
      '--slide-font': MONO,
      '--slide-heading-case': 'uppercase',
      '--slide-heading-tracking': '0.06em',
      '--slide-heading-weight': '500',
      '--slide-heading-scale': '0.85',
      '--slide-text-scale': '0.9',
      '--slide-frame': '2px',
      '--slide-justify': 'flex-start',
    },
  },
  /** Morning light: a warm slope of color, heavy white letters in the middle. */
  sunrise: {
    over: ['#b4371b', '#8a2456'],
    background: 'linear-gradient(135deg, #b4371b, #8a2456)',
    color: '#fff8f0',
    muted: '#ffe0cc',
    accent: '#ffe28a',
    look: {
      '--slide-align': 'center',
      '--slide-items': 'center',
      '--slide-heading-weight': '800',
      '--slide-heading-scale': '1.1',
    },
  },
  /** Black on white, nothing else: very large tight headings from the top. */
  poster: {
    over: ['#ffffff'],
    color: '#111111',
    muted: '#555555',
    accent: '#111111',
    look: {
      '--slide-heading-weight': '900',
      '--slide-heading-scale': '1.5',
      '--slide-heading-tracking': '-0.04em',
      '--slide-heading-leading': '1.05',
      '--slide-justify': 'flex-start',
      '--slide-padding': TIGHT,
    },
  },
  /** A terminal: green fixed-width letters on black, small and dense. */
  terminal: {
    over: ['#0b0f0c'],
    color: '#b7f5c4',
    muted: '#74a881',
    accent: '#5cff8f',
    heading: '#5cff8f',
    look: {
      '--slide-font': MONO,
      '--slide-text-scale': '0.85',
      '--slide-heading-scale': '0.8',
      '--slide-heading-weight': '700',
      '--slide-heading-tracking': '0',
      '--slide-justify': 'flex-start',
      '--slide-padding': TIGHT,
    },
  },
  /** Deep woods: cream serif headings on dark green, a bar down the side. */
  forest: {
    over: ['#16321f'],
    color: '#f1ead8',
    muted: '#b8c4a4',
    accent: '#e0b354',
    look: {
      '--slide-heading-font': SERIF,
      '--slide-heading-weight': '600',
      '--slide-bar': 'var(--soroe-space-2xl)',
    },
  },
  /** Sweets: soft pink, round purple letters, larger text in the middle. */
  candy: {
    over: ['#ffe9f1'],
    color: '#40204f',
    muted: '#74527f',
    accent: '#b3246b',
    look: {
      '--slide-font': ROUND,
      '--slide-align': 'center',
      '--slide-items': 'center',
      '--slide-text-scale': '1.1',
      '--slide-heading-weight': '800',
    },
  },
  /** Night sky: navy that deepens, light thin headings, a cold blue for what matters. */
  midnight: {
    over: ['#0d1533', '#1b1f4d'],
    background: 'linear-gradient(180deg, #0d1533, #1b1f4d)',
    color: '#e6e9ff',
    muted: '#a3abd9',
    accent: '#7ce0ff',
    look: {
      '--slide-heading-weight': '300',
      '--slide-heading-scale': '1.15',
      '--slide-heading-tracking': '0',
    },
  },
  /** Wrapping paper: brown serif on tan, the words at the bottom of the slide. */
  kraft: {
    over: ['#d9c3a0'],
    color: '#33230f',
    muted: '#5a4426',
    accent: '#7a2e12',
    look: {
      '--slide-font': SERIF,
      '--slide-justify': 'flex-end',
      '--slide-heading-weight': '700',
      '--slide-padding': WIDE,
    },
  },
  /** A road sign: black capitals on yellow, as heavy as they come. */
  signal: {
    over: ['#ffd400'],
    color: '#141414',
    muted: '#3d3500',
    accent: '#141414',
    look: {
      '--slide-heading-weight': '900',
      '--slide-heading-case': 'uppercase',
      '--slide-heading-scale': '1.25',
      '--slide-heading-tracking': '-0.02em',
      '--slide-frame': 'var(--soroe-space-l)',
    },
  },
  /** An office report: gray-blue, smaller calm text, one blue bar. */
  slate: {
    over: ['#eef1f5'],
    color: '#1f2a3a',
    muted: '#536176',
    accent: '#1d5fd1',
    look: {
      '--slide-text-scale': '0.9',
      '--slide-heading-scale': '0.9',
      '--slide-heading-weight': '600',
      '--slide-justify': 'flex-start',
      '--slide-bar': 'var(--soroe-space-l)',
    },
  },
  /** For a bright room or weak eyes: white and yellow on black, larger text. */
  contrast: {
    over: ['#000000'],
    color: '#ffffff',
    muted: '#e6e6e6',
    accent: '#ffe600',
    heading: '#ffe600',
    look: {
      '--slide-text-scale': '1.15',
      '--slide-heading-weight': '800',
      '--slide-heading-tracking': '0',
      '--slide-leading': '1.6',
    },
  },
};

/** The variables a theme sets on the slide. */
export function themeVars(theme: SlideTheme): Record<string, string> {
  return {
    '--slide-background': theme.background ?? theme.over[0] ?? 'transparent',
    '--slide-color': theme.color,
    '--slide-muted': theme.muted,
    '--slide-accent': theme.accent,
    ...(theme.heading === undefined ? {} : { '--slide-heading-color': theme.heading }),
    ...theme.look,
  };
}
