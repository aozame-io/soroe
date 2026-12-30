/**
 * Tag badges: which badge a tag gets and where it shows. Same configuration as the community
 * addon `storybook-addon-tag-badges` (`tagBadges` in the manager config, `defaultConfig`, tag
 * patterns, `display` conditions), so a manager file written for it works here.
 */

/** A tag pattern: exact string, RegExp, or the part before / after the first `:`. */
export type TagPattern = string | RegExp | { prefix?: string | RegExp; suffix?: string | RegExp };
export type TagPatterns = TagPattern | TagPattern[];

type BadgeTooltipLink = { title: string; href?: string; onClick?: () => void };
export type BadgeTooltipMessage = { title?: string; desc?: string; links?: BadgeTooltipLink[] };

type BadgePreset =
  | 'grey'
  | 'green'
  | 'turquoise'
  | 'blue'
  | 'purple'
  | 'pink'
  | 'red'
  | 'orange'
  | 'yellow';

/** CSS properties in camelCase, as React's `style` takes them. */
export type BadgeStyle = Record<string, string | number | undefined>;

export type Badge = {
  text: string;
  /** Shown instead of `text` in the compact sidebar. */
  shortText?: string;
  style?: BadgePreset | BadgeStyle;
  tooltip?: string | BadgeTooltipMessage;
};

export type BadgeContext = 'mdx' | 'sidebar' | 'toolbar';

/** The entry a badge is drawn for (sidebar item or current story). */
export type BadgeEntry = {
  id: string;
  name: string;
  type: string;
  tags: string[];
  title?: string;
  parent?: string | undefined;
};

export type BadgeFn = (params: {
  context: BadgeContext;
  entry: BadgeEntry | undefined;
  getTagParts: typeof getTagParts;
  getTagPrefix: typeof getTagPrefix;
  getTagSuffix: typeof getTagSuffix;
  tag: string;
}) => Badge;

type DisplayEntryType = 'group' | 'component' | 'docs' | 'story' | 'test';
type SidebarCondition = boolean | { skipInherited: boolean; type: DisplayEntryType };
type ListCondition = boolean | DisplayEntryType;
type OneOrMany<T> = T | T[];

export type Display = {
  mdx?: OneOrMany<ListCondition>;
  sidebar?: OneOrMany<SidebarCondition>;
  toolbar?: OneOrMany<ListCondition>;
};

export type TagBadgeParameter = { tags: TagPatterns; badge: Badge | BadgeFn; display?: Display };
export type TagBadgeParameters = TagBadgeParameter[];

/** `tagBadgesOptions` in the manager config. */
export type TagBadgesOptions = { compactSidebar?: boolean; legacyTagIntersection?: boolean };

export const KEY = 'tagBadges';
export const OPTIONS_KEY = 'tagBadgesOptions';
export const ADDON_ID = 'storybook/addon-tag-badges';
/** An MDX page asks the manager, which has the config, for the badges of some tags. */
export const BADGES_REQUEST = `${ADDON_ID}/requestMdxBadgeRender`;
export const BADGES_RESPONSE = `${ADDON_ID}/mdxBadgeRenderResponse`;

export function getTagParts(tag: string): { prefix: string; suffix: string | null } {
  const [prefix = '', ...rest] = tag.split(':');
  const suffix = rest.join(':');
  return { prefix, suffix: suffix === '' ? null : suffix };
}

export const getTagPrefix = (tag: string): string => getTagParts(tag).prefix;
export const getTagSuffix = (tag: string): string | null => getTagParts(tag).suffix;

/** A string in `prefix` / `suffix` must match the whole part. */
function partPattern(pattern: string | RegExp | undefined): RegExp {
  if (pattern === undefined) return /.*/u;
  if (pattern instanceof RegExp) return pattern;
  const start = pattern.startsWith('^') ? pattern : `^${pattern}`;
  return new RegExp(start.endsWith('$') ? start : `${start}$`, 'u');
}

export function matchTag(tag: string, patterns: TagPatterns): boolean {
  return [patterns].flat().some((pattern) => {
    if (pattern instanceof RegExp) return pattern.test(tag);
    if (typeof pattern === 'string') return tag === pattern;
    const { prefix, suffix } = getTagParts(tag);
    return (
      partPattern(pattern.prefix).test(prefix) &&
      suffix !== null &&
      partPattern(pattern.suffix).test(suffix)
    );
  });
}

export const matchTags = (tags: readonly string[], patterns: TagPatterns): string[] =>
  tags.filter((tag) => matchTag(tag, patterns));

const upperFirst = (s: string): string => `${s.charAt(0).toUpperCase()}${s.slice(1)}`;
const PRE_RELEASE_SHORT: Readonly<Record<string, string>> = {
  alpha: 'α',
  beta: 'β',
  rc: 'rc',
  experimental: 'exp',
};

export const newBadge: TagBadgeParameter = { tags: 'new', badge: { text: 'New', style: 'green' } };
export const preReleaseBadge: TagBadgeParameter = {
  tags: ['alpha', 'beta', 'rc', 'experimental'],
  badge: ({ tag }) => ({
    text: tag === 'rc' ? 'Release candidate' : upperFirst(tag),
    ...(PRE_RELEASE_SHORT[tag] === undefined ? {} : { shortText: PRE_RELEASE_SHORT[tag] }),
    style: 'purple',
  }),
};
export const deprecatedBadge: TagBadgeParameter = {
  tags: 'deprecated',
  badge: { text: 'Deprecated', shortText: 'depr', style: 'yellow' },
};
export const outdatedBadge: TagBadgeParameter = {
  tags: 'outdated',
  badge: { text: 'Outdated', shortText: 'old', style: 'orange' },
};
export const dangerBadge: TagBadgeParameter = {
  tags: 'danger',
  badge: { text: 'Danger', shortText: '⚠︎', style: 'red' },
};
export const codeOnlyBadge: TagBadgeParameter = {
  tags: ['code-only'],
  badge: { text: 'Code Only', shortText: 'code', style: 'grey' },
};
export const versionBadge: TagBadgeParameter = {
  tags: [{ prefix: 'v' }, { prefix: 'version' }],
  badge: ({ getTagSuffix: suffixOf, tag }) => {
    const version = suffixOf(tag) ?? '';
    return { text: version, style: version.startsWith('0') ? 'turquoise' : 'blue' };
  },
};

export const defaultConfig: TagBadgeParameters = [
  newBadge,
  preReleaseBadge,
  deprecatedBadge,
  outdatedBadge,
  dangerBadge,
  codeOnlyBadge,
  versionBadge,
];

export const DISPLAY_DEFAULTS = {
  mdx: ['story', 'component'],
  sidebar: [
    { type: 'story', skipInherited: true },
    { type: 'test', skipInherited: true },
    { type: 'docs', skipInherited: true },
    { type: 'component', skipInherited: false },
    { type: 'group', skipInherited: false },
  ],
  toolbar: ['docs', 'story', 'test'],
} satisfies Required<Display>;

export type DisplayDecision = 'always' | 'never' | 'skip-inherited';

/** Whether a badge config shows for an entry type in a context (first matching condition wins). */
export function shouldDisplay(
  config: TagBadgeParameter,
  context: BadgeContext,
  type: string,
): DisplayDecision {
  if (type === 'root') return 'never';
  const conditions: unknown[] = [config.display?.[context] ?? DISPLAY_DEFAULTS[context]].flat();
  const decisions = conditions.flatMap((condition): DisplayDecision[] => {
    if (condition === true || condition === type) return ['always'];
    if (condition === false) return ['never'];
    if (
      context === 'sidebar' &&
      typeof condition === 'object' &&
      condition !== null &&
      Reflect.get(condition, 'type') === type
    )
      return [Reflect.get(condition, 'skipInherited') === true ? 'skip-inherited' : 'always'];
    return [];
  });
  return decisions[0] ?? 'never';
}

function badgeOf(
  config: TagBadgeParameter,
  tag: string,
  context: BadgeContext,
  entry: BadgeEntry | undefined,
): Badge {
  return typeof config.badge === 'function'
    ? config.badge({ context, entry, getTagParts, getTagPrefix, getTagSuffix, tag })
    : config.badge;
}

export type ShownBadge = { tag: string; badge: Badge };

/**
 * The badges of an entry in a context, in config order (each tag once, with the first config it
 * matches). With `parent`, a `skipInherited` badge is left out when the parent has the tag and
 * shows a badge for it, as in `storybook-addon-tag-badges`.
 */
export function badgesFor(
  configs: TagBadgeParameters,
  context: BadgeContext,
  entry: Pick<BadgeEntry, 'type' | 'tags'> & Partial<BadgeEntry>,
  parent?: BadgeEntry,
): ShownBadge[] {
  const seen = new Set<string>();
  const out: ShownBadge[] = [];
  let shownAbove: Set<string> | undefined;
  const { id, name } = entry;
  // An MDX page only sends the tags: a badge function then gets no entry
  const known = id === undefined || name === undefined ? undefined : { ...entry, id, name };
  const parentShows = (tag: string): boolean => {
    if (parent === undefined || parent.type === 'root' || !parent.tags.includes(tag)) return false;
    shownAbove ??= new Set(badgesFor(configs, context, parent).map((b) => b.tag));
    return shownAbove.has(tag);
  };
  configs.forEach((config) => {
    const decision = shouldDisplay(config, context, entry.type);
    if (decision === 'never') return;
    matchTags(entry.tags, config.tags).forEach((tag) => {
      if (seen.has(tag)) return;
      if (decision === 'skip-inherited' && parentShows(tag)) return;
      seen.add(tag);
      out.push({ tag, badge: badgeOf(config, tag, context, known) });
    });
  });
  return out;
}

const PRESETS: Readonly<Record<BadgePreset, readonly [number, number, number, number]>> = {
  // hue, saturation, and the lightness of background / border / text
  green: [130, 100, 74, 34],
  purple: [257, 100, 84, 64],
  blue: [194, 100, 74, 34],
  grey: [0, 0, 84, 34],
  orange: [16, 100, 74, 34],
  red: [0, 100, 44, 64],
  yellow: [36, 100, 74, 34],
  pink: [330, 100, 74, 34],
  turquoise: [157, 100, 74, 34],
};
const TEXT_LIGHTNESS: Partial<Record<BadgePreset, number>> = { green: 6, red: 94 };

/** CSS properties of a badge style: a preset's colours, or the given object. */
export function badgeStyle(style: Badge['style']): BadgeStyle {
  if (style === undefined) return {};
  if (typeof style === 'object') return { ...style };
  const [hue, sat, bg, border] = PRESETS[style];
  const text = TEXT_LIGHTNESS[style] ?? 12;
  return {
    backgroundColor: `hsl(${String(hue)}, ${String(sat)}%, ${String(bg)}%)`,
    borderColor: `hsl(${String(hue)}, ${String(sat)}%, ${String(border)}%)`,
    color: `hsl(${String(hue)}, ${String(sat)}%, ${String(text)}%)`,
  };
}

const UNITLESS = new Set([
  'fontWeight',
  'lineHeight',
  'opacity',
  'zIndex',
  'flex',
  'flexGrow',
  'flexShrink',
  'order',
]);

/** A camelCase style object as a `style` attribute. `borderColor` becomes an inset ring. */
export function styleText(style: BadgeStyle): string {
  const { borderColor, ...rest } = style;
  const decls = Object.entries(rest)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => {
      const prop = k.replaceAll(/[A-Z]/gu, (c) => `-${c.toLowerCase()}`);
      const value = typeof v === 'number' && !UNITLESS.has(k) ? `${String(v)}px` : String(v);
      return `${prop}:${value}`;
    });
  if (borderColor !== undefined) decls.push(`box-shadow:inset 0 0 0 1px ${String(borderColor)}`);
  return decls.join(';');
}
