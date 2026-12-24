/**
 * Tools for looking at a page, for any framework or none: `@soroe/ui/page`. They work over the whole
 * page they run in, and Soroe's catalog has the same ones. They know nothing of the components of
 * Soroe UI.
 */
export { FORMATS, formatColor } from './color';
export type { Conditions } from './mediaQuery';
export type { Vision } from './vision';
export type { Rgba } from './contrast';
export { emulatePage, type PageConditions, type PageEmulator } from './look';
export { inspectPage } from './inspect';
export { measurePage } from './measure';
export { pickColor, type PickedColor, type PickOptions } from './pick';
export type { PageText, PageToolOptions, PageWords } from './say';
export { variablesWith } from './tokens';
