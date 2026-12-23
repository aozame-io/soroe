/**
 * The sizes to choose from, as real browsers and devices offer them:
 *
 * - Chrome, Edge zoom: `kPresetBrowserZoomFactors` (Chromium, third_party/blink/common/page/page_zoom.cc)
 * - Chrome, Edge font size: `fontSizeOptions_` (Chromium, settings/appearance_page/appearance_page.ts)
 * - Firefox zoom: the default of the `toolkit.zoomManager.zoomValues` preference
 * - Safari zoom: the Page Zoom list of its settings. Safari's source is not public; the list is as
 *   apps that copy it give it
 * - iPhone, iPad: the Body style of each Dynamic Type size (Human Interface Guidelines, Typography),
 *   against its default of 17pt
 * - Android: the font scales of Settings > Display size and text (0.85 to 2)
 */
import { t } from '../../client/i18n';
import type { Rendering } from './shared';

type Option = readonly [value: unknown, title: string];
type Options = (Option | { label: string; options: readonly Option[] })[];

const CHROME_ZOOM = [0.25, 0.33, 0.5, 0.67, 0.75, 0.8, 0.9, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5];
const FIREFOX_ZOOM = [0.3, 0.5, 0.67, 0.8, 0.9, 1.1, 1.2, 1.33, 1.5, 1.7, 2, 2.4, 3, 4, 5];
const SAFARI_ZOOM = [0.5, 0.75, 0.85, 1.15, 1.25, 1.5, 1.75, 2, 2.5, 3];
const ANDROID_TEXT = [0.85, 1.15, 1.3, 1.5, 1.8, 2];
const CHROME_FONT_PX = [9, 12, 20, 24];
const IOS_BODY_PT = [14, 15, 16, 19, 21, 23, 28, 33, 40, 47, 53];

const percent = (factor: number): string => `${String(Math.round(factor * 100))}%`;
const zooms = (factors: readonly number[]): Option[] => factors.map((f) => [f, percent(f)]);

/** Sizes in the unit the setting itself uses, as shares of its default. */
const fontSizes = (sizes: readonly number[], normal: number, unit: string): Option[] =>
  sizes.map((size) => {
    const textScale = Math.round((size / normal) * 10_000) / 10_000;
    return [{ textScale }, `${percent(textScale)} (${String(size)}${unit})`];
  });

/** `options` after the default, and the current value when a link or a story set one of its own. */
function withCurrent(current: unknown, title: string, options: Options): Options {
  const known = options.flatMap((item) => ('label' in item ? item.options : [item]));
  const isKnown =
    current === undefined || known.some(([v]) => JSON.stringify(v) === JSON.stringify(current));
  return [[null, '100%'], ...(isKnown ? [] : [[current, title] as const]), ...options];
}

export const zoomOptions = ({ browserZoom }: Rendering): Options =>
  withCurrent(browserZoom, percent(browserZoom ?? 1), [
    { label: 'Chrome, Edge', options: zooms(CHROME_ZOOM) },
    { label: 'Firefox', options: zooms(FIREFOX_ZOOM) },
    { label: 'Safari', options: zooms(SAFARI_ZOOM) },
    {
      label: t('{browser} (system text size)', { browser: 'Android Chrome' }),
      options: zooms(ANDROID_TEXT),
    },
  ]);

/** The part of the conditions that the text size row chooses. */
export function textSizeOf({ textScale, textZoom }: Rendering): Rendering | undefined {
  if (textZoom !== undefined) return { textZoom };
  return textScale === undefined ? undefined : { textScale };
}

export const textOptions = (current: Rendering): Options =>
  withCurrent(textSizeOf(current), percent(current.textZoom ?? current.textScale ?? 1), [
    {
      label: t('{browser} (rem, em)', { browser: 'Chrome, Edge' }),
      options: fontSizes(CHROME_FONT_PX, 16, 'px'),
    },
    {
      label: t('{browser} (rem, em)', { browser: 'iPhone, iPad' }),
      options: fontSizes(IOS_BODY_PT, 17, 'pt'),
    },
    {
      label: t('{browser} (all text)', { browser: 'Android Firefox, WebView' }),
      options: ANDROID_TEXT.map((textZoom) => [{ textZoom }, percent(textZoom)]),
    },
  ]);
