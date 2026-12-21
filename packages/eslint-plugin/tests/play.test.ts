import awaitInteractions from '../src/rules/await-interactions';
import contextInPlayFunction from '../src/rules/context-in-play-function';
import useStorybookExpect from '../src/rules/use-storybook-expect';
import useStorybookTestingLibrary from '../src/rules/use-storybook-testing-library';
import { run } from './ruleTester';

const TEST =
  "import { expect, userEvent } from '@soroe/soroe/test';\nimport { Button } from './Button';\n";

run('await-interactions', awaitInteractions, {
  valid: [
    `${TEST}export const A = { play: async ({ canvas }) => { await userEvent.click(canvas.getByRole('button')); } };`,
    `${TEST}export const A = { play: async () => { await expect(1).toBe(1); await waitFor(() => {}); } };`,
    `${TEST}export const A = { play: () => userEvent.click(x) };`,
    `${TEST}function f() { return userEvent.click(x); }`,
    `${TEST}export const A = { play: async () => { await (canvas.findByRole('x'))!; } };`,
    `${TEST}export const A = { play: async () => { expect(1).not.toBe(2); canvas.getByRole('x'); } };`,
    // a userEvent that is not the one from @soroe/soroe/test is left alone
    "import userEvent from '@testing-library/user-event';\nexport const A = { play: () => { userEvent.click(x); } };",
    "import { lib } from 'lib';\nconst userEvent = lib();\nexport const A = { play: () => { userEvent.click(x); } };",
  ],
  invalid: [
    {
      code: `${TEST}export const A = { play: async ({ canvas }) => { userEvent.click(canvas.getByRole('button')); } };`,
      output: `${TEST}export const A = { play: async ({ canvas }) => { await userEvent.click(canvas.getByRole('button')); } };`,
      errors: [
        {
          messageId: 'interactionShouldBeAwaited',
          data: { method: 'userEvent' },
          suggestions: [
            {
              messageId: 'fixSuggestion',
              output: `${TEST}export const A = { play: async ({ canvas }) => { await userEvent.click(canvas.getByRole('button')); } };`,
            },
          ],
        },
      ],
    },
    {
      code: `${TEST}export const A = { play: ({ canvas }) => { expect(canvas.getByRole('x')).toBeVisible(); } };`,
      output: `${TEST}export const A = { play: async ({ canvas }) => { await expect(canvas.getByRole('x')).toBeVisible(); } };`,
      errors: [
        {
          messageId: 'interactionShouldBeAwaited',
          data: { method: 'toBeVisible' },
          suggestions: 1,
        },
      ],
    },
    {
      code: `${TEST}export const A = { play() { canvas.findByRole('x'); } };`,
      output: `${TEST}export const A = { async play() { await canvas.findByRole('x'); } };`,
      errors: [
        { messageId: 'interactionShouldBeAwaited', data: { method: 'findByRole' }, suggestions: 1 },
      ],
    },
    {
      code: `${TEST}export const B = { play: async (ctx) => { Primary.play!(ctx); waitFor(() => {}); } };`,
      output: `${TEST}export const B = { play: async (ctx) => { await Primary.play!(ctx); await waitFor(() => {}); } };`,
      errors: [
        { messageId: 'interactionShouldBeAwaited', data: { method: 'play' }, suggestions: 1 },
        { messageId: 'interactionShouldBeAwaited', data: { method: 'waitFor' }, suggestions: 1 },
      ],
    },
    {
      code: `${TEST}export const B = { play: async (ctx) => { Primary.play(ctx); } };`,
      output: `${TEST}export const B = { play: async (ctx) => { await Primary.play(ctx); } };`,
      errors: [
        { messageId: 'interactionShouldBeAwaited', data: { method: 'play' }, suggestions: 1 },
      ],
    },
    // Storybook's own test library counts too
    {
      code: "import { userEvent } from 'storybook/test';\nuserEvent.click(x);",
      output: "import { userEvent } from 'storybook/test';\nawait userEvent.click(x);",
      errors: [{ messageId: 'interactionShouldBeAwaited', suggestions: 1 }],
    },
  ],
});

run('context-in-play-function', contextInPlayFunction, {
  valid: [
    'export const B = { play: async (context) => { await Primary.play(context); } };',
    'export const B = { play: async (context) => { await Primary.play!(context); } };',
    'export const B = { play: async ({ context }) => { await Primary.play(context); } };',
    'export const B = { play: async ({ canvas, ...rest }) => { await Primary.play({ ...rest, canvas }); } };',
    'export const B = { play: async (ctx) => { await Primary.play({ ...ctx, extra: 1 }); } };',
    'export const B = { play: async () => { other(); } };',
  ],
  invalid: [
    {
      code: 'export const B = { play: async () => { await Primary.play(); } };',
      errors: [{ messageId: 'passContextToPlayFunction' }],
    },
    {
      code: 'export const B = { play: async (context) => { await Primary.play({ canvas }); } };',
      errors: [{ messageId: 'passContextToPlayFunction' }],
    },
    {
      code: 'export const B = { play: async ({ canvas }) => { await Primary.play(canvas); } };',
      errors: [{ messageId: 'passContextToPlayFunction' }],
    },
    {
      code: 'export const B = { play: async ([a]) => { await Primary.play(a); } };',
      errors: [{ messageId: 'passContextToPlayFunction' }],
    },
    {
      code: 'export const B = { async play(context) { await Primary.play(context); } };',
      errors: [{ messageId: 'passContextToPlayFunction' }],
    },
    {
      code: 'export const B = { play: async (context) => { await Primary.play(context, 1); } };',
      errors: [{ messageId: 'passContextToPlayFunction' }],
    },
  ],
});

run('use-storybook-expect', useStorybookExpect, {
  valid: [
    "import { expect } from '@soroe/soroe/test';\nawait expect(1).toBe(1);",
    "import { expect } from 'storybook/test';\nexpect(1);",
    "import { expect } from '@storybook/jest';\nexpect(1);",
    'foo.expect(1);',
  ],
  invalid: [
    { code: 'await expect(1).toBe(1);', errors: [{ messageId: 'useExpectFromStorybook' }] },
    {
      code: "import { expect } from 'vitest';\nimport { fn } from '@soroe/soroe/test';\nexpect(1);",
      errors: [{ messageId: 'useExpectFromStorybook' }],
    },
    {
      code: "import expect from '@soroe/soroe/test';\nexpect(1);",
      errors: [{ messageId: 'useExpectFromStorybook' }],
    },
  ],
});

run('use-storybook-testing-library', useStorybookTestingLibrary, {
  valid: ["import { within } from '@soroe/soroe/test';", "import x from 'testing-library-like';"],
  invalid: [
    {
      code: "import { within } from '@testing-library/dom';",
      output: "import { within } from '@soroe/soroe/test';",
      errors: [
        {
          messageId: 'dontUseTestingLibraryDirectly',
          data: { library: '@testing-library/dom' },
          suggestions: [
            { messageId: 'updateImports', output: "import { within } from '@soroe/soroe/test';" },
          ],
        },
      ],
    },
    {
      code: 'import userEvent from "@testing-library/user-event";',
      output: 'import { userEvent } from "@soroe/soroe/test";',
      errors: [{ messageId: 'dontUseTestingLibraryDirectly', suggestions: 1 }],
    },
    {
      code: "import userEvent, {   within,\n  screen } from '@testing-library/react';",
      output: "import { userEvent, within, screen } from '@soroe/soroe/test';",
      errors: [{ messageId: 'dontUseTestingLibraryDirectly', suggestions: 1 }],
    },
    {
      code: "import '@testing-library/jest-dom';",
      output: "import '@soroe/soroe/test';",
      errors: [{ messageId: 'dontUseTestingLibraryDirectly', suggestions: 1 }],
    },
  ],
});
