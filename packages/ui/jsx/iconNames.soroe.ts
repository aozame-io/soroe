/**
 * The icons that Soroe's screens and its addons name: `icon: 'search'`, or `{ svg }`.
 */
import { iconPaths, type IconRef } from '../src/icons';

export type NamedIcon = IconRef;
export const markupOf = (icon: object | string): string | undefined =>
  isNamed(icon) ? iconPaths(icon) : undefined;

const isNamed = (icon: object | string): icon is IconRef =>
  typeof icon === 'string' || 'svg' in icon;
