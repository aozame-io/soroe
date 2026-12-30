/**
 * What a project can change in the sidebar. Addon authors' type checks read this file, so it and
 * what it imports stay free of JSX (tests/manager/managerTypes.test.ts).
 */
import type { TreeNode } from './sidebarTree';

/** `addons.setConfig({ sidebar })`, as in Storybook. */
export type SidebarOptions = {
  /** Show top-level groups as section headers (default true). */
  showRoots?: boolean | undefined;
  /** Root ids (sanitized top-level title) collapsed at start. */
  collapsedRoots?: string[] | undefined;
  /** Custom label: return a string or DOM (`undefined` keeps the name). */
  renderLabel?: ((item: SidebarItem) => Node | string | undefined) | undefined;
  /** Accessible name of the entry, for labels that show more than the name (`undefined` keeps the name). */
  renderAriaLabel?: ((item: SidebarItem) => string | undefined) | undefined;
};

/** What `renderLabel` / `renderAriaLabel` get for a sidebar entry (the fields of Storybook's `HashEntry` they use). */
export type SidebarItem = {
  id: string;
  name: string;
  type: TreeNode['kind'] | 'root';
  tags: string[];
  /** The tags as Storybook 11 gives them to a component or group (docs pages and tests do not count). */
  storyTags?: string[] | undefined;
  /** Id of the entry it sits in. */
  parent: string | undefined;
};
