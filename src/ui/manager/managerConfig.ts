import type { IndexEntry } from '../../shared/types';
import type { ThemePair, ThemeVars } from '../../theming';
import type { Locale } from '../common/i18n';
import type { SidebarOptions } from './sidebar/sidebarOptions';

/** What `layoutCustomisations` functions get (the part of Storybook's `State` they use). */
export type LayoutState = {
  path: string;
  storyId: string | undefined;
  viewMode: 'story' | 'docs';
  singleStory: boolean;
  index: Record<string, IndexEntry>;
  layout: {
    isFullscreen: boolean;
    panelPosition: 'bottom' | 'right';
    showNav: boolean;
    showPanel: boolean;
    showToolbar: boolean;
  };
};

type Customisation = (state: LayoutState, defaultValue: boolean) => boolean | undefined;

/** Options of `addons.setConfig()` (same names as Storybook's manager config). */
export type ManagerConfig = {
  /**
   * A complete theme from `create()` or `themes.*`, or one for each mode: `{ light, dark }` (Soroe's own),
   * of which the user's choice of light or dark, else the OS, picks one. Unset: follow the OS, like
   * Storybook's `themes.normal`.
   */
  theme?: ThemeVars | ThemePair | undefined;
  /**
   * Language of the catalog UI. Unset: the browser's. A user's own choice (settings, Language) wins.
   */
  locale?: Locale | undefined;
  /**
   * `'browser'`: on a first visit the components are shown in the declared language that is closest to
   * the browser's. Unset: in the project's own, as in Storybook. A link's `globals=locale:…` and the
   * user's own choice win. A canvas opened by itself, as tests do, is not affected.
   */
  componentLocale?: 'browser' | undefined;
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
   * `renderTime` is the other way round: hidden unless `hidden` is `false`.
   */
  toolbar?: Record<string, { hidden?: boolean }> | undefined;
  /** Sidebar width, panel height (bottom) and width (right), in px. */
  navSize?: number | undefined;
  bottomPanelHeight?: number | undefined;
  rightPanelWidth?: number | undefined;
  sidebar?: SidebarOptions | undefined;
  /**
   * Show or hide the sidebar, toolbar or addon panel per story (Storybook's). Return `undefined`
   * (or `defaultValue`) to keep what the user chose.
   */
  layoutCustomisations?:
    | {
        showSidebar?: Customisation | undefined;
        showToolbar?: Customisation | undefined;
        showPanel?: Customisation | undefined;
      }
    | undefined;
  /** Options of addons, under their own keys (e.g. `tagBadges`). */
  [addonKey: string]: unknown;
};
