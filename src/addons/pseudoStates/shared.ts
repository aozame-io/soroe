import type { PseudoState } from './rewrite';

/** Global set by the toolbar menu: `{ hover: true, focusVisible: true }`. */
export const PSEUDO_GLOBAL = 'pseudo';

export const LABELS: Record<PseudoState, string> = {
  hover: 'Hover',
  active: 'Active',
  'focus-visible': 'Focus visible',
  'focus-within': 'Focus within',
  focus: 'Focus',
  visited: 'Visited',
  link: 'Link',
  target: 'Target',
};

/**
 * The keys of `parameters.pseudo` and of the `pseudo` global, as in Storybook's pseudo-states addon
 * (`PSEUDO_STATES`): camelCase names for the pseudo-classes, e.g. `focusVisible` for `:focus-visible`.
 */
export const PSEUDO_KEYS: Record<PseudoState, string> = {
  hover: 'hover',
  active: 'active',
  'focus-visible': 'focusVisible',
  'focus-within': 'focusWithin',
  focus: 'focus',
  visited: 'visited',
  link: 'link',
  target: 'target',
};
