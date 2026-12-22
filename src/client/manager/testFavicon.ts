/** The tab's icon shows how the tests are doing, as in Storybook: a dot in the corner. */
type Summary = {
  running: boolean;
  crashed: boolean;
  errors: number;
  warnings: number;
  passed: number;
};

const COLORS = {
  critical: '#1d2330',
  negative: '#d6334b',
  warning: '#e0a100',
  active: '#3b82f6',
  positive: '#1f9d55',
} as const;

function colorOf(s: Summary): string | undefined {
  if (s.crashed) return COLORS.critical;
  if (s.errors > 0) return COLORS.negative;
  if (s.warnings > 0) return COLORS.warning;
  if (s.running) return COLORS.active;
  return s.passed > 0 ? COLORS.positive : undefined;
}

let original: string | undefined;

/** Leaves the icon alone when the project has its own (`managerHead`). */
export function showTestStatus(summary: Summary): void {
  const links = document.head.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]');
  const [link] = links;
  if (link === undefined || links.length > 1) return;
  original ??= link.href;
  if (!original.startsWith('data:image/svg+xml,') || !original.endsWith('%3C/svg%3E')) return;
  const color = colorOf(summary);
  const dot = `<circle cx='12' cy='12' r='3.5' fill='${color ?? ''}' stroke='white'/></svg>`;
  const href =
    color === undefined ? original : original.replace(/%3C\/svg%3E$/u, encodeURIComponent(dot));
  if (link.href !== href) link.href = href;
}
