/** Checks the story on screen with axe and tells the manager what it found. */
import type { ToManager } from '../../shared/channel/channel';
import { a11yMode, checkA11y, NO_RESULTS } from '../../story/run/a11y';
import type { PreparedStory } from '../../story/run/compose';

export type A11yReports = {
  /** axe runs only when the manager's Accessibility tab is open, or for `soroe test`. */
  enabled: boolean;
  /** `mine`: the token of the render whose result it is. */
  report: (mine: number, prepared: PreparedStory) => Promise<void>;
  /** Turns checks on (and checks the story on screen, if there is one) or off. */
  turn: (on: boolean, mine: number, shown: PreparedStory | undefined) => Promise<void>;
};

export function createA11yReports(
  root: HTMLElement,
  post: (msg: ToManager) => void,
  isCurrent: (mine: number) => boolean,
): A11yReports {
  const reports: A11yReports = {
    enabled: false,
    report: async (mine, prepared) => {
      const mode = a11yMode(prepared.parameters);
      if (!isCurrent(mine)) return;
      if (mode === 'off') {
        post({ type: 'a11yResults', id: prepared.id, mode, ...NO_RESULTS });
        return;
      }
      if (!reports.enabled) return;
      const results = await checkA11y(root, prepared.parameters);
      if (isCurrent(mine)) post({ type: 'a11yResults', id: prepared.id, mode, ...results });
    },
    turn: async (on, mine, shown) => {
      reports.enabled = on;
      if (on && shown !== undefined) await reports.report(mine, shown);
    },
  };
  return reports;
}
