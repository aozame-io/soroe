/**
 * Backgrounds and viewport, in Storybook 9's shapes (shared by the manager and the preview):
 *
 * - `parameters.backgrounds = { options: { dark: { name: 'Dark', value: '#333' } }, default?, disable?, grid? }`
 * - `globals.backgrounds = { value: 'dark', grid: true }` (a plain string means `{ value }`)
 * - `parameters.viewport = { options: { mobile1: { name, styles: { width: '320px', height: '568px' } } }, disable? }`
 *   (an option of Soroe's own shape can have `device: 'iphone'` too)
 * - `globals.viewport = { value: 'mobile1', isRotated: false }` (value may also be `'320-568'`)
 */
import { isRecord, stringOr } from '../guards';
import type { Globals, Parameters } from '../types';
import { DEVICE_VIEWPORTS } from './viewportDevices';

export type Background = { name: string; value: string };
/** What the browser in a viewport can say it is (`navigator.userAgent` and the like, src/story/pageDevice.ts). */
const DEVICE_NAMES = [
  'iphone',
  'ipad',
  'android',
  'android-tablet',
  'mac',
  'windows',
  'windows-tablet',
] as const;
export type DeviceName = (typeof DEVICE_NAMES)[number];

export type Viewport = {
  name: string;
  styles: { width: string; height: string };
  type?: string;
  /** What the browser says it is while the viewport is chosen. Without one, only the size changes. */
  device?: DeviceName;
  /** The heading it is listed under in the toolbar's menu. */
  group?: string;
};

export const DEFAULT_BACKGROUNDS: Record<string, Background> = {
  light: { name: 'light', value: '#F8F8F8' },
  dark: { name: 'dark', value: '#333' },
};

export const MINIMAL_VIEWPORTS: Record<string, Viewport> = {
  mobile1: { name: 'Small mobile', styles: { height: '568px', width: '320px' }, type: 'mobile' },
  mobile2: { name: 'Large mobile', styles: { height: '896px', width: '414px' }, type: 'mobile' },
  tablet: { name: 'Tablet', styles: { height: '1112px', width: '834px' }, type: 'tablet' },
  desktop: { name: 'Desktop', styles: { height: '1024px', width: '1280px' }, type: 'desktop' },
};

/** The menu of a project that sets no `parameters.viewport.options`: Storybook's sizes, then devices. */
const DEFAULT_VIEWPORTS: Record<string, Viewport> = { ...MINIMAL_VIEWPORTS, ...DEVICE_VIEWPORTS };

/** Storybook's smallest size that can be dragged or typed, and the largest its URLs can hold. */
export const MIN_SIDE = 40;
export const MAX_SIDE = 9999;

function section(parameters: Parameters, key: string): Record<string, unknown> {
  const value: unknown = parameters[key];
  return isRecord(value) ? value : {};
}

function isBackground(v: unknown): v is Background {
  return isRecord(v) && typeof v['name'] === 'string' && typeof v['value'] === 'string';
}

function isViewport(v: unknown): v is Viewport {
  return (
    isRecord(v) &&
    typeof v['name'] === 'string' &&
    isRecord(v['styles']) &&
    typeof v['styles']['width'] === 'string' &&
    typeof v['styles']['height'] === 'string'
  );
}

function optionsOf<T>(raw: unknown, guard: (v: unknown) => v is T): Record<string, T> | undefined {
  if (!isRecord(raw)) return undefined;
  return Object.fromEntries(Object.entries(raw).filter((e): e is [string, T] => guard(e[1])));
}

export function backgroundsDisabled(parameters: Parameters): boolean {
  return section(parameters, 'backgrounds')['disable'] === true;
}

export function backgroundOptions(parameters: Parameters): Record<string, Background> {
  return (
    optionsOf(section(parameters, 'backgrounds')['options'], isBackground) ?? DEFAULT_BACKGROUNDS
  );
}

export function backgroundGlobal(globals: Globals): { value?: string | undefined; grid: boolean } {
  const g: unknown = globals['backgrounds'];
  if (typeof g === 'string') return { value: g, grid: false };
  if (!isRecord(g)) return { grid: false };
  return { value: stringOr(g['value']), grid: g['grid'] === true };
}

/** The CSS color for the current globals (`undefined` = leave the page's own background). */
export function backgroundColor(globals: Globals, parameters: Parameters): string | undefined {
  if (backgroundsDisabled(parameters)) return undefined;
  const key =
    backgroundGlobal(globals).value ?? stringOr(section(parameters, 'backgrounds')['default']);
  return key === undefined ? undefined : backgroundOptions(parameters)[key]?.value;
}

export type GridSettings = {
  cellSize: number;
  cellAmount: number;
  opacity: number;
  offsetX: number;
  offsetY: number;
};

const positive = (v: unknown, fallback: number): number =>
  typeof v === 'number' && v > 0 ? v : fallback;
const numberOr = (v: unknown, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;

/**
 * `parameters.backgrounds.grid`, with Storybook's defaults: cells of 20px, a stronger line every 5
 * cells, opacity 0.5. The grid starts where the story does: 20px in on a docs page, 16px with the
 * `padded` layout (also the default one), 0 otherwise.
 */
export function gridSettings(parameters: Parameters, docs = false): GridSettings {
  const raw = section(parameters, 'backgrounds')['grid'];
  const grid = isRecord(raw) ? raw : {};
  const { layout } = parameters;
  const offset = docs ? 20 : layout === undefined || layout === 'padded' ? 16 : 0;
  return {
    cellSize: positive(grid['cellSize'], 20),
    cellAmount: positive(grid['cellAmount'], 5),
    opacity: numberOr(grid['opacity'], 0.5),
    offsetX: numberOr(grid['offsetX'], offset),
    offsetY: numberOr(grid['offsetY'], offset),
  };
}

export function viewportDisabled(parameters: Parameters): boolean {
  return section(parameters, 'viewport')['disable'] === true;
}

export function viewportOptions(parameters: Parameters): Record<string, Viewport> {
  return optionsOf(section(parameters, 'viewport')['options'], isViewport) ?? DEFAULT_VIEWPORTS;
}

export function viewportGlobal(globals: Globals): {
  value?: string | undefined;
  isRotated: boolean;
} {
  const g: unknown = globals['viewport'];
  if (typeof g === 'string') return { value: g, isRotated: false };
  if (!isRecord(g)) return { isRotated: false };
  return { value: stringOr(g['value']), isRotated: g['isRotated'] === true };
}

const PX = /^(?<n>\d+(?:\.\d+)?)(?:px)?$/u;
const FREE_SIZE = /^(?<w>[^-]+)-(?<h>[^-]+)$/u;

function px(value: string): number | undefined {
  const n = PX.exec(value.trim())?.groups?.['n'];
  return n === undefined ? undefined : Number(n);
}

/** Pixel size of the selected viewport (rotation applied), or `undefined` for "fill the canvas". */
export function viewportSize(
  globals: Globals,
  parameters: Parameters,
): { w: number; h: number } | undefined {
  if (viewportDisabled(parameters)) return undefined;
  const { value, isRotated } = viewportGlobal(globals);
  if (value === undefined || value === 'responsive') return undefined;
  const option = viewportOptions(parameters)[value];
  const free = FREE_SIZE.exec(value)?.groups;
  const width = option?.styles.width ?? free?.['w'];
  const height = option?.styles.height ?? free?.['h'];
  let w = width === undefined ? undefined : px(width);
  let h = height === undefined ? undefined : px(height);
  if (w === undefined || h === undefined) return undefined;
  if (option === undefined) [w, h] = [Math.max(w, MIN_SIDE), Math.max(h, MIN_SIDE)];
  return isRotated ? { w: h, h: w } : { w, h };
}

/** What the browser has to say it is in the selected viewport; `undefined` for itself. */
export function viewportDeviceName(
  globals: Globals,
  parameters: Parameters,
): DeviceName | undefined {
  const { value = '' } = viewportGlobal(globals);
  const options = viewportOptions(parameters);
  if (viewportDisabled(parameters) || !Object.hasOwn(options, value)) return undefined;
  return DEVICE_NAMES.find((name) => name === options[value]?.device);
}
