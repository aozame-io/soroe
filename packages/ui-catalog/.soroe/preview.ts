import type { Preview } from '@soroe/soroe';

import '@soroe/ui/fonts.css';
import '@soroe/ui/tokens.css';
import { withSurface } from '../stories/withSurface';
import { LOCALES } from '../texts/locales';
import { translate } from '../texts/translate';
// oxlint-disable-next-line import/no-unassigned-import -- hooks into Preact
import '../translated';

const preview: Preview = {
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    // 24px targets are in WCAG 2.2 AA; axe leaves that rule off
    a11y: { test: 'error', rules: { 'target-size': { enabled: true } } },
    controls: { expanded: true },
    docs: { translate },
    i18n: { defaultLocale: 'en-US', locales: LOCALES },
  },
  decorators: [withSurface],
};

export default preview;
