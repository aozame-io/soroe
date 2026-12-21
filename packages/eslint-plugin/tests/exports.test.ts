import { expect, test } from 'bun:test';

import defaultExports from '../src/rules/default-exports';
import noRedundantStoryName from '../src/rules/no-redundant-story-name';
import preferPascalCase, { toPascalCase } from '../src/rules/prefer-pascal-case';
import storyExports from '../src/rules/story-exports';
import { run } from './ruleTester';

const PREVIEW = "import preview from '../.web-catalog/preview';\n";

run('default-exports', defaultExports, {
  valid: [
    'export default { component: Button }',
    'const meta = {}; export { meta as default };',
    `${PREVIEW}const meta = preview.meta({}); export const A = meta.story();`,
    "import { storiesOf } from '@storybook/react'; storiesOf('A', module);",
  ],
  invalid: [
    {
      code: "import { Button } from './Button';\nexport const Primary = {};",
      filename: '/p/src/Button.stories.tsx',
      output:
        "import { Button } from './Button';\nexport default { component: Button }\nexport const Primary = {};",
      errors: [
        {
          messageId: 'shouldHaveDefaultExport',
          suggestions: [
            {
              messageId: 'fixSuggestion',
              output:
                "import { Button } from './Button';\nexport default { component: Button }\nexport const Primary = {};",
            },
          ],
        },
      ],
    },
    {
      code: "import { Other } from './Other';\nexport const Primary = {};",
      filename: 'C:\\p\\Button.stories.tsx',
      output: "import { Other } from './Other';\nexport default {}\nexport const Primary = {};",
      errors: [{ messageId: 'shouldHaveDefaultExport', suggestions: 1 }],
    },
    // a `.meta()` that is not on the preview is not CSF Factories
    {
      code: "import x from './x';\nx.meta({});",
      output: "import x from './x';\nexport default {}\nx.meta({});",
      errors: [{ messageId: 'shouldHaveDefaultExport', suggestions: 1 }],
    },
  ],
});

run('story-exports', storyExports, {
  valid: [
    'export default {}; export const Primary = {};',
    'export default {}; export function Primary() {}',
    'const A = {}; export default {}; export { A };',
    "export default { includeStories: ['A'] }; export const A = {}; export const b = 1;",
    `${PREVIEW}const meta = preview.meta({}); export const A = meta.story();`,
    "import { storiesOf } from '@storybook/react'; export default {};",
    // not a story file shape (no meta): left to default-exports
    'export const helper = 1;',
  ],
  invalid: [
    { code: 'export default {};', errors: [{ messageId: 'shouldHaveStoryExport' }] },
    {
      code: 'export default {}; export const __namedExportsOrder = [];',
      errors: [{ messageId: 'shouldHaveStoryExport' }],
    },
    {
      code: 'export default { excludeStories: /.*/ }; export const A = {};',
      errors: [{ messageId: 'shouldHaveStoryExportWithFilters' }],
    },
    {
      code: "export default { includeStories: ['B'] }; export const A = {};",
      errors: [{ messageId: 'shouldHaveStoryExportWithFilters' }],
    },
    // with CSF Factories only `meta.story()` exports count
    {
      code: `${PREVIEW}const meta = preview.meta({}); export const data = {};`,
      errors: [{ messageId: 'shouldHaveStoryExport' }],
    },
  ],
});

test('toPascalCase', () => {
  expect(toPascalCase('primary_button')).toBe('PrimaryButton');
  expect(toPascalCase('primary-button')).toBe('PrimaryButton');
  expect(toPascalCase('primaryButton')).toBe('PrimaryButton');
  expect(toPascalCase('with$sign')).toBe('Withsign');
});

run('prefer-pascal-case', preferPascalCase, {
  valid: [
    'export default {}; export const Primary = {};',
    'export default {}; export const _hidden = {};',
    "export default { excludeStories: ['mockData'] }; export const mockData = {};",
    'export default { excludeStories: /^mock/ }; export const mockData = {};',
    "import { storiesOf } from '@storybook/react'; export const primary = {};",
    `${PREVIEW}const meta = preview.meta({}); export const data = {}; export const A = meta.story();`,
    'export default {}; export function primary() {}',
  ],
  invalid: [
    {
      code: 'export default {};\nexport const primary_button: Story = {};\nprimary_button.args = {};',
      errors: [
        {
          messageId: 'usePascalCase',
          data: { name: 'primary_button' },
          suggestions: [
            {
              messageId: 'convertToPascalCase',
              output:
                'export default {};\nexport const PrimaryButton: Story = {};\nPrimaryButton.args = {};',
            },
          ],
        },
      ],
    },
    {
      code: `${PREVIEW}const meta = preview.meta({});\nexport const primary = meta.story();`,
      errors: [
        {
          messageId: 'usePascalCase',
          suggestions: [
            {
              messageId: 'convertToPascalCase',
              output: `${PREVIEW}const meta = preview.meta({});\nexport const Primary = meta.story();`,
            },
          ],
        },
      ],
    },
  ],
});

run('no-redundant-story-name', noRedundantStoryName, {
  valid: [
    "export const Primary = { name: 'Main' };",
    'export const Primary = { args: {} };',
    'export const Primary = { name };',
    'export const Primary = () => null;',
    "Primary.storyName = 'Main';",
    "const x = (Primary.storyName = 'Primary');",
    "Primary.name = 'Primary';",
    "a.b.storyName = 'B';",
    'export const A = meta.story();',
    "export const A = Primary.extend({ name: 'A' });",
    'export function Primary() {}',
    'export const [A] = [1];',
  ],
  invalid: [
    {
      code: "export const PrimaryButton = { name: 'Primary Button', args: {} };",
      errors: [
        {
          messageId: 'storyNameIsRedundant',
          suggestions: [
            {
              messageId: 'removeRedundantName',
              output: 'export const PrimaryButton = {  args: {} };',
            },
          ],
        },
      ],
    },
    {
      code: "export const Primary = { storyName: 'Primary' } satisfies Story;",
      errors: [
        {
          messageId: 'storyNameIsRedundant',
          suggestions: [
            {
              messageId: 'removeRedundantName',
              output: 'export const Primary = {  } satisfies Story;',
            },
          ],
        },
      ],
    },
    {
      code: "export const Primary = meta.story({ name: 'Primary' });",
      errors: [
        {
          messageId: 'storyNameIsRedundant',
          suggestions: [
            {
              messageId: 'removeRedundantName',
              output: 'export const Primary = meta.story({  });',
            },
          ],
        },
      ],
    },
    {
      code: "export const Primary = () => null;\nPrimary.storyName = 'Primary';",
      errors: [
        {
          messageId: 'storyNameIsRedundant',
          suggestions: [
            { messageId: 'removeRedundantName', output: 'export const Primary = () => null;\n' },
          ],
        },
      ],
    },
  ],
});
