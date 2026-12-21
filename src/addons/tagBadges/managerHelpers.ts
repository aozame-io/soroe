/**
 * `@soroe/soroe/addons/tag-badges/manager-helpers`: what `storybook-addon-tag-badges/manager-helpers`
 * exports, for `.soroe/manager.ts` (custom badge configs, calling `renderLabel` from your own).
 */
export { renderAriaLabel, renderBadge, renderLabel } from './labels';
export {
  codeOnlyBadge,
  dangerBadge,
  defaultConfig,
  deprecatedBadge,
  getTagParts,
  getTagPrefix,
  getTagSuffix,
  matchTag,
  matchTags,
  newBadge,
  outdatedBadge,
  preReleaseBadge,
  versionBadge,
  type Badge,
  type BadgeFn,
  type BadgeTooltipMessage,
  type Display,
  type TagBadgeParameter,
  type TagBadgeParameters,
  type TagBadgesOptions,
  type TagPattern,
  type TagPatterns,
} from './shared';
