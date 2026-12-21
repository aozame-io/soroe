import type { ThemeVars } from '../../theming';
import type { SidebarOptions } from './sidebar';

/** Options of `addons.setConfig()` (same names as Storybook's manager config). */
export type ManagerConfig = {
  /** A complete theme from `create()` or `themes.*`. Unset: follow the OS, like Storybook's `themes.normal`. */
  theme?: ThemeVars | undefined;
  /** Id of the panel to open first (unless the user picked another one before). */
  selectedPanel?: string | undefined;
  /** `false` turns off the keyboard shortcuts. */
  enableShortcuts?: boolean | undefined;
  /** `false` hides the toolbar. */
  showToolbar?: boolean | undefined;
  /** `false` hides the sidebar / the addon panel at start. */
  showNav?: boolean | undefined;
  showPanel?: boolean | undefined;
  /** Where the addon panel goes. */
  panelPosition?: 'bottom' | 'right' | undefined;
  /**
   * Hide toolbar items by id: core `zoom`, `remount`, `fullscreen`, `eject`, `copy`, and addon
   * tools (`storybook/background`, `storybook/viewport`, `storybook/outline`, …).
   */
  toolbar?: Record<string, { hidden?: boolean }> | undefined;
  /** Sidebar width, panel height (bottom) and width (right), in px. */
  navSize?: number | undefined;
  bottomPanelHeight?: number | undefined;
  rightPanelWidth?: number | undefined;
  sidebar?: SidebarOptions | undefined;
};
