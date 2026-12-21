/**
 * Generates the MDX corpora. Deterministic (no randomness), so every run compiles the same text.
 *   small   one Storybook-style docs page (~2.4 KB): imports, <Meta>, blocks, prose, code, lists, JSX
 *   huge    the same sections repeated 64× (~60 KB), like a long hand-written guide
 *   project 200 pages of 1–4 sections each (~550 KB), as in a design system with many MDX docs
 * Pages import `@soroe/soroe/blocks` and a CSF file through `STORIES` (a path relative to the page).
 */
export const STORIES = '../../src/components/Button.stories';

const section = (i: number): string => `
## Section ${i}: usage

Use the **primary** button for the main action of a view, and \`variant="ghost"\` for
secondary actions. See [the guidelines](https://example.com/guide/${i}) and *keep* labels short.
Inline expressions work too: {${i} * 2} items, {String(Stories.Primary.args?.label ?? 'Button')}.

<Canvas of={Stories.Primary} />

> **Note** Buttons that delete data use \`danger\`. Never put two primary buttons side by side.

1. Pick the variant
2. Write a verb as the label
   - "Save", not "OK"
   - "Delete project", not "Yes"
3. Check contrast in both themes

\`\`\`tsx
import { Button } from './Button';

export const Example${i} = () => (
  <Button variant="primary" onClick={() => console.log('clicked ${i}')}>
    Save changes
  </Button>
);
\`\`\`

<div style={{ display: 'flex', gap: 8 }}>
  <Button {...Stories.Primary.args} label="Inline ${i}" />
</div>

### Props ${i}

<ArgTypes of={Stories} />

---
`;

const header = (
  title: string,
): string => `import { ArgTypes, Canvas, Controls, Description, Meta, Primary, Stories as AllStories } from '@soroe/soroe/blocks';

import * as Stories from '${STORIES}';
import { Button } from '${STORIES.replace('.stories', '')}';

export const meta = { owner: 'design-system', updated: '2026-12-21' };

<Meta of={Stories} name="${title}" />

# ${title}

<Description />

This page documents the button in prose, with live examples rendered from its stories.

<Primary />

<Controls />
`;

export const page = (title: string, sections: number): string =>
  `${
    header(title) + Array.from({ length: sections }, (_, i) => section(i + 1)).join('')
  }\n<AllStories />\n`;

export const small = (): string => page('Button guide', 2);
export const huge = (): string => page('Button handbook', 64);
export const project = (n = 200): { name: string; code: string }[] =>
  Array.from({ length: n }, (_, i) => ({
    name: `page-${String(i).padStart(3, '0')}.mdx`,
    code: page(`Guide ${i}`, 1 + (i % 4)),
  }));
