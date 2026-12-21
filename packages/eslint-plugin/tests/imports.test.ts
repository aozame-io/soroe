import noRendererPackages from '../src/rules/no-renderer-packages';
import noStoriesOf from '../src/rules/no-stories-of';
import { run } from './ruleTester';

run('no-renderer-packages', noRendererPackages, {
  valid: [
    "import type { Meta } from '@soroe/soroe';",
    "import { nextjs } from '@storybook/nextjs';",
  ],
  invalid: [
    {
      code: "import type { Meta } from '@storybook/react';",
      errors: [{ messageId: 'noRendererPackages', data: { rendererPackage: '@storybook/react' } }],
    },
    { code: "import { h } from '@storybook/vue3';", errors: [{ messageId: 'noRendererPackages' }] },
  ],
});

run('no-stories-of', noStoriesOf, {
  valid: ["import { other } from '@storybook/react';"],
  invalid: [
    {
      code: "import { storiesOf } from '@storybook/react';",
      errors: [{ messageId: 'doNotUseStoriesOf' }],
    },
    { code: "import { 'storiesOf' as s } from 'x';", errors: [{ messageId: 'doNotUseStoriesOf' }] },
  ],
});
