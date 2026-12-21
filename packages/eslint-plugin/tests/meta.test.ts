import csfComponent from '../src/rules/csf-component';
import hierarchySeparator from '../src/rules/hierarchy-separator';
import metaSatisfiesType from '../src/rules/meta-satisfies-type';
import noTitlePropertyInMeta from '../src/rules/no-title-property-in-meta';
import { run } from './ruleTester';

const PREVIEW = "import preview from '../.web-catalog/preview';\n";

run('csf-component', csfComponent, {
  valid: [
    'export default { component: Button }',
    'const meta = { component: Button } satisfies Meta<typeof Button>; export default meta;',
    `${PREVIEW}const meta = preview.meta({ component: Button });`,
    // not a preview factory: left alone
    "import other from './other'; other.meta({});",
    'export default someCall()',
  ],
  invalid: [
    {
      code: "export default { title: 'Button' }",
      errors: [{ messageId: 'missingComponentProperty' }],
    },
    {
      code: "const meta: Meta = { title: 'Button' }; export default meta;",
      errors: [{ messageId: 'missingComponentProperty' }],
    },
    {
      code: `${PREVIEW}const meta = preview.meta({ args: {} });`,
      errors: [{ messageId: 'missingComponentProperty' }],
    },
    {
      code: `${PREVIEW}const m = { args: {} }; const meta = preview.type<{ args: {} }>().meta(m);`,
      errors: [{ messageId: 'missingComponentProperty' }],
    },
  ],
});

run('hierarchy-separator', hierarchySeparator, {
  valid: [
    "export default { title: 'Examples/Button' }",
    'export default { title: TITLE }',
    'export default { component: Button }',
  ],
  invalid: [
    {
      code: "export default { title: 'Examples|Button' }",
      output: "export default { title: 'Examples/Button' }",
      errors: [
        {
          messageId: 'deprecatedHierarchySeparator',
          data: { metaTitle: "'Examples|Button'" },
          suggestions: [
            {
              messageId: 'useCorrectSeparators',
              output: "export default { title: 'Examples/Button' }",
            },
          ],
        },
      ],
    },
    {
      code: `${PREVIEW}const meta = preview.meta({ title: 'A|B|C' });`,
      output: `${PREVIEW}const meta = preview.meta({ title: 'A/B/C' });`,
      errors: [
        {
          messageId: 'deprecatedHierarchySeparator',
          suggestions: [
            {
              messageId: 'useCorrectSeparators',
              output: `${PREVIEW}const meta = preview.meta({ title: 'A/B/C' });`,
            },
          ],
        },
      ],
    },
  ],
});

run('no-title-property-in-meta', noTitlePropertyInMeta, {
  valid: ['export default { component: Button }', `${PREVIEW}preview.meta({ component: Button });`],
  invalid: [
    {
      code: "export default { title: 'Button', component: Button }",
      errors: [
        {
          messageId: 'noTitleInMeta',
          suggestions: [
            { messageId: 'removeTitleInMeta', output: 'export default {  component: Button }' },
          ],
        },
      ],
    },
    {
      code: `${PREVIEW}preview.meta({ component: Button, title: 'Button' });`,
      errors: [
        {
          messageId: 'noTitleInMeta',
          suggestions: [
            {
              messageId: 'removeTitleInMeta',
              output: `${PREVIEW}preview.meta({ component: Button,  });`,
            },
          ],
        },
      ],
    },
  ],
});

run('meta-satisfies-type', metaSatisfiesType, {
  valid: [
    'export default { component: Button } satisfies Meta<typeof Button>',
    'const meta = { component: Button } satisfies Meta; export default meta;',
    'export default someCall()',
  ],
  invalid: [
    {
      code: 'export default { component: Button } as Meta<typeof Button>',
      output: 'export default { component: Button } satisfies Meta<typeof Button>',
      errors: [{ messageId: 'metaShouldSatisfyType' }],
    },
    {
      code: 'export default ({ component: Button }) as (Meta)',
      output: 'export default ({ component: Button }) satisfies (Meta)',
      errors: [{ messageId: 'metaShouldSatisfyType' }],
    },
    {
      code: 'const meta: Meta<typeof Button> = { component: Button }; export default meta;',
      output:
        'const meta = { component: Button } satisfies Meta<typeof Button>; export default meta;',
      errors: [{ messageId: 'metaShouldSatisfyType' }],
    },
    // nothing to rewrite: reported without a fix
    {
      code: 'export default { component: Button }',
      errors: [{ messageId: 'metaShouldSatisfyType' }],
    },
  ],
});
