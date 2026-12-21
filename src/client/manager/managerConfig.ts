import type { ThemeVars } from '../../theming';

/** Options of `addons.setConfig()` (same names as Storybook's manager config). */
export type ManagerConfig = {
  /** A complete theme from `create()` or `themes.*`. Unset: follow the OS, like Storybook's `themes.normal`. */
  theme?: ThemeVars | undefined;
  /** Id of the panel to open first (unless the user picked another one before). */
  selectedPanel?: string | undefined;
  /** `false` turns off the single-key shortcuts (F, A, S, M, …). */
  enableShortcuts?: boolean | undefined;
  /** `false` hides the toolbar. */
  showToolbar?: boolean | undefined;
  /** Hide toolbar tools by id: `{ zoom: { hidden: true } }`. */
  toolbar?: Record<string, { hidden?: boolean }> | undefined;
  /** Initial width of the sidebar and height of the panel, in px. */
  navSize?: number | undefined;
  bottomPanelHeight?: number | undefined;
};
