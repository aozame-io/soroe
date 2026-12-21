import staticCsfProperties from '../src/rules/static-csf-properties';
import { run } from './ruleTester';

const PREVIEW = "import preview from '../.web-catalog/preview';\n";

run('static-csf-properties', staticCsfProperties, {
  valid: [
    "export default { title: 'A', id: 'a', tags: ['x'], includeStories: ['A'], excludeStories: /^mock/ };",
    "export default { title: 'A' as const };",
    "export default { ...base, title: 'A' };",
    "export default { [key]: value, 'other': 1 };",
    "export default {}; export const A = { tags: ['x'] };",
    // stories filtered out by excludeStories are not stories
    "export default { excludeStories: ['data'] }; export const data = { tags: list };",
    `${PREVIEW}const meta = preview.meta({ title: 'A' }); export const A = meta.story({ tags: ['x'] });`,
    `${PREVIEW}const m = { title: 'A' }; const meta = preview.meta(m);`,
    // CSF 3 stories in a CSF Factories file are not checked (and the reverse)
    `${PREVIEW}const meta = preview.meta({}); export const A = { tags: list };`,
    'export default {}; export const A = meta.story({ tags: list });',
    // not a story file
    'export const A = { tags: list };',
    "import other from './other'; other.meta(x);",
    'export default {}; export function A() {}\nexport type T = {};',
    'const tags = []; export default {}; export { tags as default2 }; export { unknown };',
    'export default {}; export const A = {}; other.tags = list; A.args = {}; a.b.tags = [];',
    'export default {}; export const A = {}; if (x) { A.tags = list; }',
  ],
  invalid: [
    {
      code: 'const TITLE = "A";\nexport default { title: TITLE };',
      errors: [
        { messageId: 'dynamicProperty', data: { property: 'title', expected: 'a string literal' } },
      ],
    },
    { code: "export default { title: 'A' + suffix };", errors: [{ messageId: 'dynamicProperty' }] },
    { code: 'export default { title: `A` };', errors: [{ messageId: 'dynamicProperty' }] },
    { code: "export default { id: 'a' + b };", errors: [{ messageId: 'dynamicProperty' }] },
    { code: "export default { tags: ['a', b] };", errors: [{ messageId: 'dynamicProperty' }] },
    // a single string is not read by web-catalog's indexer
    { code: "export default { includeStories: 'A' };", errors: [{ messageId: 'dynamicProperty' }] },
    {
      code: 'export default { excludeStories: list };',
      errors: [{ messageId: 'dynamicProperty' }],
    },
    {
      code: 'export default {}; export const A = { tags: list };',
      errors: [{ messageId: 'dynamicProperty' }],
    },
    {
      code: "export default { title: 'A', ...base };",
      errors: [
        {
          messageId: 'propertyBeforeSpread',
          suggestions: [
            {
              messageId: 'movePropertyAfterSpread',
              output: "export default {  ...base, title: 'A' };",
            },
          ],
        },
      ],
    },
    {
      code: "export default { 'title': 'A' , ...base };",
      errors: [
        {
          messageId: 'propertyBeforeSpread',
          suggestions: [
            {
              messageId: 'movePropertyAfterSpread',
              output: "export default {  ...base, 'title': 'A' };",
            },
          ],
        },
      ],
    },
    {
      code: 'const meta = { title: TITLE };\nexport { meta as default };\nconst A = { tags: list };\nexport { A };',
      errors: [{ messageId: 'dynamicProperty' }, { messageId: 'dynamicProperty' }],
    },
    {
      code: "export default {}; export const A = {};\nA.tags = ['x'];",
      errors: [{ messageId: 'tagsAssignment', data: { story: 'A' } }],
    },
    {
      code: `${PREVIEW}const meta = preview.meta({}); export const A = meta.story();\nA.tags = ['x'];`,
      errors: [{ messageId: 'tagsAssignment' }],
    },
    {
      code: `${PREVIEW}const meta = preview.meta({ tags: list }); export const A = meta.story({ tags: list });`,
      errors: [{ messageId: 'dynamicProperty' }, { messageId: 'dynamicProperty' }],
    },
    {
      code: `${PREVIEW}const meta = preview.meta(getMeta());`,
      errors: [{ messageId: 'unresolvableFactoryMeta' }],
    },
    {
      code: `${PREVIEW}const meta = preview.meta();`,
      errors: [{ messageId: 'unresolvableFactoryMeta' }],
    },
    {
      code: `${PREVIEW}let m = {}; m = { title: x }; const meta = preview.meta(m);`,
      errors: [{ messageId: 'unresolvableFactoryMeta' }],
    },
    {
      code: "import preview from './not-a-preview-file';\nconst meta = preview.meta({});",
      errors: [{ messageId: 'invalidPreviewImport' }],
    },
  ],
});
