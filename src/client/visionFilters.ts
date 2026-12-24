/** Names of the vision simulator's filters (Storybook a11y addon's `globals.vision`). Browser-safe, no DOM. */
import { VISION } from '#ui/page/vision';

import type { MessageKey } from './locales/ja';

export type VisionFilter = { label: MessageKey; filter: string; description?: MessageKey };

export const VISION_FILTERS: Readonly<Record<string, VisionFilter>> = {
  blurred: {
    label: 'Blurred vision',
    filter: VISION.blurred,
    description: '22.9% of users',
  },
  reducedContrast: {
    label: 'Reduced contrast',
    filter: VISION.reducedContrast,
    description: '10% of users',
  },
  deuteranopia: {
    label: 'Deuteranopia',
    filter: VISION.deuteranopia,
    // Includes deuteranomaly, whose severity ranges up to deuteranopia.
    description: '3.26% of users\nMachado et al. 2009',
  },
  protanopia: {
    label: 'Protanopia',
    filter: VISION.protanopia,
    // Includes protanomaly, whose severity ranges up to protanopia.
    description: '1.25% of users\nMachado et al. 2009',
  },
  tritanopiaMachado: {
    label: 'Tritanopia (inaccurate)',
    filter: VISION.tritanopiaMachado,
    description: '0.016% of users\nMachado et al. 2009',
  },
  tritanopia: {
    label: 'Tritanopia',
    filter: VISION.tritanopia,
    description: '0.016% of users\nBrettel et al. 1997',
  },
  achromatopsia: {
    label: 'Achromatopsia',
    filter: VISION.achromatopsia,
    description: '0.0001% of users',
  },
  grayscale: {
    label: 'Grayscale',
    filter: VISION.grayscale,
  },
};
