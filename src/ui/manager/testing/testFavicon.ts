/** The tab's icon shows how the tests are doing, as in Storybook: a dot in the corner. */
import { showDotInTab } from '../sidebar/tabIcon';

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

export function showTestStatus(summary: Summary): void {
  showDotInTab(colorOf(summary));
}
