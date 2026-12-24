/**
 * The colors, sizes and fonts of the mails. A mail program reads no CSS variables, so these are the
 * tokens of Soroe UI as plain values, written into each `style`. The test beside the catalog
 * (tests/emails.test.ts) compares them with the tokens.
 */
export type EmailColors = {
  /** Around the card: `--soroe-bg` */
  bg: string;
  /** The card: `--soroe-surface` */
  surface: string;
  /** The box of a code or of the facts: `--soroe-surface-hover` */
  box: string;
  /** `--soroe-border` */
  border: string;
  /** `--soroe-text` */
  text: string;
  /** `--soroe-text-muted` */
  muted: string;
  /** The button and the links: `--soroe-accent` */
  accent: string;
  /** The text on the button: `--soroe-on-accent` */
  onAccent: string;
  /** The text of a warning: `--soroe-warning` */
  warning: string;
  /** The box of a warning: `--soroe-warning-soft` */
  warningSoft: string;
};

export const LIGHT: EmailColors = {
  bg: '#f6f7f9',
  surface: '#ffffff',
  box: '#f0f2f5',
  border: '#e3e6ea',
  text: '#1d2330',
  muted: '#4c525b',
  accent: '#5b5bd6',
  onAccent: '#ffffff',
  warning: '#724a00',
  warningSoft: '#fff3d6',
};

/** For mail programs that follow `prefers-color-scheme`. The others keep the light colors or turn them around by themselves. */
export const DARK: EmailColors = {
  bg: '#15171b',
  surface: '#1c1f24',
  box: '#2c2f35',
  border: '#3a3f48',
  text: '#e6e8eb',
  muted: '#bbc0c8',
  accent: '#8f8ff0',
  onAccent: '#0f1012',
  warning: '#f2b26b',
  warningSoft: '#3a2e14',
};

/** `--soroe-text-*`, `--soroe-space-*` and `--soroe-radius-m`, in px. */
export const SIZES = {
  textS: 12,
  textM: 14,
  textL: 16,
  textXl: 20,
  spaceM: 8,
  spaceL: 12,
  spaceXl: 16,
  space2xl: 24,
  space3xl: 32,
  /** All corners. A program that draws no round corners shows the same boxes with square ones. */
  radius: 6,
  /** The card around the mail: twice that, as it holds boxes with round corners itself. */
  radiusCard: 12,
  /** The widest the card gets. Narrower windows get all of their width. */
  width: 560,
} as const;

/**
 * `--soroe-font` without the web font: most mail programs load none. Japanese and Chinese name
 * their own fonts, as the same character has another shape in each.
 */
const FONTS: Readonly<Record<string, string>> = {
  ja: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Hiragino Sans', 'Noto Sans JP', Meiryo, sans-serif",
  zh: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'PingFang SC', 'Noto Sans SC', 'Microsoft YaHei', sans-serif",
};
const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

export const fontOf = (lang: string): string => FONTS[lang.slice(0, 2)] ?? FONT;

/** `--soroe-font-mono` without the web font, for a code to type in. */
export const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Courier New', monospace";
