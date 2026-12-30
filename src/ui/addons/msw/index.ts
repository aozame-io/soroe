/**
 * `@soroe/soroe/addons/msw`: Mock Service Worker in stories, the same API as `msw-storybook-addon`
 * (ported from it) without installing Storybook, which that package requires. Needs `msw` 2.8 or later, or 3.
 */
import type { PreviewAddon } from '../../../previewApi';
import { definePreviewAddon } from '../../../story/run/addon';
import { createPreviewAnnotations } from './annotations';
import type { SetupFunction } from './types';

export type { MswApi } from './types';

/** Registers the addon in a CSF Next preview (`definePreview({ addons: [addonMsw()] })`). */
export default function addonMsw(setup?: SetupFunction): PreviewAddon {
  return definePreviewAddon(createPreviewAnnotations(setup));
}
