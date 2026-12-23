/**
 * The look of the pages Soroe writes to disk for people (the visual test report, the coverage
 * pages, the manifest page): Soroe UI's colors, sizes and fonts as plain CSS. These pages are
 * opened from a folder or from a CI artifact, where no stylesheet or font can be fetched, so the
 * values are written into each page. They follow the system's light or dark mode.
 */
import { themes, themeToCssVars, type ThemeVars } from '../theming';

/** Names packages/ui/src/tokens/purpose.css gives a value that a theme does not set: [light, dark]. */
export const REPORT_STATUS_COLORS: Record<string, [light: string, dark: string]> = {
  '--soroe-danger': ['#991e3b', '#ff93a9'],
  '--soroe-danger-soft': ['#fdecee', '#3d1f26'],
  '--soroe-success': ['#075d36', '#7fd4a0'],
  '--soroe-success-soft': ['#e6f6ec', '#17382a'],
  '--soroe-warning': ['#724a00', '#f2b26b'],
  '--soroe-warning-soft': ['#fff3d6', '#3a2e14'],
};

/** The names the pages use; a theme has more, for the catalog's own screen. */
const FROM_THEME = [
  '--soroe-bg',
  '--soroe-surface',
  '--soroe-surface-hover',
  '--soroe-border',
  '--soroe-text',
  '--soroe-text-muted',
  '--soroe-accent',
  '--soroe-accent-soft',
];

function vars(theme: ThemeVars, at: 0 | 1): string {
  const fromTheme = themeToCssVars(theme);
  return [
    ...FROM_THEME.map((name) => `${name}:${fromTheme[name] ?? ''}`),
    ...Object.entries(REPORT_STATUS_COLORS).map(([name, values]) => `${name}:${values[at]}`),
  ].join(';');
}

/** Variables and the base of a page: put it first in the page's `<style>`. */
export const REPORT_BASE_CSS = `
:root{color-scheme:light dark;${vars(themes.light, 0)};--soroe-radius-s:4px;--soroe-radius-m:6px;--soroe-font:"Soroe Sans",-apple-system,blinkmacsystemfont,"Segoe UI",roboto,"Hiragino Sans","Noto Sans JP","Noto Sans CJK JP","BIZ UDPGothic",meiryo,system-ui,sans-serif;--soroe-font-mono:"Soroe Mono",ui-monospace,"SFMono-Regular",menlo,consolas,"BIZ UDGothic",monospace}
@media (prefers-color-scheme:dark){:root{${vars(themes.dark, 1)}}}
body{margin:0;padding:24px;font:14px/1.5 var(--soroe-font);color:var(--soroe-text);background:var(--soroe-bg)}
h1{margin:0 0 12px;font-size:20px;font-weight:600}
h2{margin:24px 0 8px;font-size:16px;font-weight:600}
a{color:var(--soroe-accent)}
:focus-visible{outline:2px solid var(--soroe-accent);outline-offset:2px}
code,pre{font-family:var(--soroe-font-mono);font-size:12px}
table{border-collapse:collapse}
th{font-weight:600;color:var(--soroe-text-muted)}
`;
