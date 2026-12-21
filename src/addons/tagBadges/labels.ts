/** Tag badges: the badge elements, the sidebar label functions and the toolbar tool. */
import { addons, type API, h, type SidebarItem } from '../../manager';
import {
  type Badge,
  type BadgeContext,
  type BadgeEntry,
  badgesFor,
  badgeStyle,
  defaultConfig,
  KEY,
  OPTIONS_KEY,
  type ShownBadge,
  styleText,
  type TagBadgeParameters,
  type TagBadgesOptions,
  tooltipText,
} from './shared';

const COMPACT_WIDTH = 40;

export function readConfig(): TagBadgeParameters {
  const value = addons.getConfig()[KEY];
  return Array.isArray(value) ? (value as TagBadgeParameters) : defaultConfig;
}

function readOptions(): TagBadgesOptions {
  const value = addons.getConfig()[OPTIONS_KEY];
  return typeof value === 'object' && value !== null ? value : {};
}

/** Sidebar entries seen so far: parents are drawn before their children, so a child finds its parent here. */
const seen = new Map<string, SidebarItem>();

/** The badge an entry shows in the sidebar (one per entry, the first that matches). */
function sidebarBadge(item: SidebarItem): ShownBadge | undefined {
  seen.set(item.id, item);
  const parent = item.parent === undefined ? undefined : seen.get(item.parent);
  return badgesFor(readConfig(), 'sidebar', item, parent)[0];
}

/** A badge element. */
export function renderBadge(badge: Badge, context: BadgeContext, compact = false): HTMLElement {
  const base: Record<string, string | number> = {
    display: 'inline-block',
    flexShrink: 0,
    fontSize: 11,
    lineHeight: '12px',
    fontWeight: 700,
    borderRadius: '3em',
    padding: context === 'sidebar' ? '3px 8px' : '4px 12px',
    backgroundColor: 'var(--surface-2)',
    color: 'var(--text)',
    whiteSpace: 'nowrap',
  };
  if (context === 'sidebar')
    Object.assign(base, { overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' });
  if (compact)
    Object.assign(base, {
      width: `${String(COMPACT_WIDTH)}px`,
      padding: '3px 6px',
      textAlign: 'center',
    });
  const tooltip = tooltipText(badge.tooltip);
  const text = compact ? (badge.shortText ?? badge.text) : badge.text;
  return h(
    'span',
    {
      class: 'soroe-tag-badge',
      style: styleText({ ...base, ...badgeStyle(badge.style) }),
      title: context === 'sidebar' ? (compact ? badge.text : undefined) : tooltip,
      'data-context': context,
    },
    text,
  );
}

/** Sidebar `renderLabel`: the name followed by the entry's badge (`undefined` when it has none). */
export function renderLabel(item: SidebarItem): HTMLElement | undefined {
  const shown = sidebarBadge(item);
  if (shown === undefined) return undefined;
  return h(
    'span',
    { style: 'display:flex;gap:6px;align-items:center;min-width:0' },
    h('span', { style: 'flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis' }, item.name),
    renderBadge(shown.badge, 'sidebar', readOptions().compactSidebar === true),
  );
}

/** Sidebar `renderAriaLabel`: "Button. Deprecated" when the entry shows a badge. */
export function renderAriaLabel(item: SidebarItem): string | undefined {
  const shown = sidebarBadge(item);
  return shown === undefined ? undefined : `${item.name}. ${shown.badge.text}`;
}

function currentEntry(api: API): BadgeEntry | undefined {
  const story = api.getCurrentStoryData();
  if (story === undefined) return undefined;
  const test = api.getData(story.id)?.subtype === 'test';
  return {
    id: story.id,
    name: story.name,
    title: story.title,
    type: test ? 'test' : story.type,
    tags: story.tags,
  };
}

export function Tool(api: API): HTMLElement | null {
  const entry = currentEntry(api);
  if (entry === undefined) return null;
  const shown = badgesFor(readConfig(), 'toolbar', entry);
  if (shown.length === 0) return null;
  return h(
    'span',
    { class: 'soroe-tag-badges', style: 'display:flex;gap:6px;align-items:center;padding:0 4px' },
    shown.map(({ badge }) => renderBadge(badge, 'toolbar')),
  );
}
