/**
 * The look of the pages Soroe writes to disk for people (the visual test report, the coverage
 * pages, the manifest page): the colors, sizes and fonts as plain CSS. These pages are
 * opened from a folder or from a CI artifact, where no stylesheet or font can be fetched, so the
 * values are written into each page. They follow the system's light or dark mode.
 */
import { chevronRight } from '#ui/drawings';

import { ownPath } from '../../shared/ownPaths';
import { escapeHtml } from '../../shared/request/escapeHtml';
import { themes, themeToCssVars, type ThemeVars } from '../../theming';

/** Names vendor/ui/tokens.css (Najimu) gives a value that a theme does not set: [light, dark]. */
export const REPORT_STATUS_COLORS: Record<string, [light: string, dark: string]> = {
  '--soroe-danger': ['#821932', '#ff93a9'],
  '--soroe-danger-soft': ['#fdecee', '#3d1f26'],
  '--soroe-success': ['#064e2d', '#7fd4a0'],
  '--soroe-success-soft': ['#e6f6ec', '#17382a'],
  '--soroe-warning': ['#5d3d00', '#f2b26b'],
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

/** The sizes Najimu's parts read; the same as in vendor/ui/tokens.css (tests/repo/reportStyle.test.ts). */
export const REPORT_SIZES: Record<string, string> = {
  '--soroe-text-s': '14px',
  '--soroe-weight-medium': '600',
  '--soroe-weight-bold': '600',
  '--soroe-space-2xs': '2px',
  '--soroe-space-xs': '4px',
  '--soroe-space-s': '6px',
  '--soroe-space-m': '8px',
  '--soroe-space-l': '12px',
  '--soroe-control-s': '28px',
  '--soroe-icon-s': '16px',
  '--soroe-icon-m': '18px',
  '--soroe-layer-raised': '1',
  '--soroe-radius-full': '999px',
};
const SIZES = Object.entries(REPORT_SIZES)
  .map(([name, value]) => `${name}:${value}`)
  .join(';');

export type ReportTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

/** Najimu's badge as HTML text. `html` is put in as it is. The parts here need `reportPartsCss`. */
export const reportBadge = (tone: ReportTone, html: string): string =>
  `<span class="soroe-badge${tone === 'neutral' ? '' : ` soroe-badge-is-${tone}`}">${html}</span>`;

/** Najimu's table as HTML text, from its `<thead>` and `<tbody>`. `label` says what the rows are. */
export const reportTable = (label: string, html: string): string =>
  `<div class="soroe-table-scroll" role="region" aria-label="${escapeHtml(label)}" tabindex="0"><table class="soroe-table">${html}</table></div>`;

/** Najimu's disclosure as HTML text: `title` and `html` are put in as they are. */
export const reportDisclosure = (title: string, html: string): string =>
  `<details class="soroe-text-disclosure"><summary><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${chevronRight}"/></svg><span>${title}</span></summary><div>${html}</div></details>`;

type ReportPart = 'badge' | 'table' | 'text';

/** The rules of these parts of Najimu, for the page's `<style>`. `text` has the disclosure. */
export const reportPartsCss = async (...parts: ReportPart[]): Promise<string> => {
  const read = parts.map((part) => Bun.file(ownPath(`#ui/styles/${part}.css`)).text());
  const rules = await Promise.all(read);
  return rules.join('');
};

/** Variables and the base of a page: put it first in the page's `<style>`. */
export const REPORT_BASE_CSS = `
:root{color-scheme:light dark;${vars(themes.light, 0)};--soroe-accent-text:var(--soroe-accent);--soroe-accent-mark:var(--soroe-accent);--soroe-surface-raised:var(--soroe-surface);--soroe-motion-fast:0s;--soroe-motion-slow:0s;${SIZES};--soroe-radius-s:4px;--soroe-radius-m:6px;--soroe-font:"Soroe Sans",-apple-system,blinkmacsystemfont,"Segoe UI",roboto,"Hiragino Sans","Noto Sans JP","Noto Sans CJK JP","BIZ UDPGothic",meiryo,system-ui,sans-serif;--soroe-font-mono:"Soroe Mono",ui-monospace,"SFMono-Regular",menlo,consolas,"BIZ UDGothic",monospace}
@media (prefers-color-scheme:dark){:root{${vars(themes.dark, 1)}}}
body{margin:0;padding:24px;font:14px/1.5 var(--soroe-font);color:var(--soroe-text);background:var(--soroe-bg)}
h1{margin:0 0 12px;font-size:20px;font-weight:600}
h2{margin:24px 0 8px;font-size:16px;font-weight:600}
a{color:var(--soroe-accent)}
:focus-visible{outline:2px solid var(--soroe-accent);outline-offset:2px}
code,pre{font-family:var(--soroe-font-mono);font-size:12px}
.soroe-text-disclosure>summary>svg{width:var(--soroe-icon-m);height:var(--soroe-icon-m)}
`;
