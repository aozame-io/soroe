import type { PseudoState } from './rewrite';

/** Global set by the toolbar menu: `{ hover: true, focus: true }`. */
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
