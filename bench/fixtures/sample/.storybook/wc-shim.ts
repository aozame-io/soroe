// Maps the soroe story imports onto Storybook so the story files stay byte-identical.
// Spies, mocks and waitFor come from Storybook; soroe's small DOM helpers (no Storybook counterpart) from soroe.
// (Imported, then exported: Storybook rewrites `storybook/test` imports to a global and can't re-export one.)
import { fn as sbFn, mocked as sbMocked, sb as sbSb, waitFor as sbWaitFor } from 'storybook/test';

export const fn = sbFn;
export const mocked = sbMocked;
export const sb = sbSb;
export const waitFor = sbWaitFor;
export { assert, find, type, sleep } from '../node_modules/@soroe/soroe/src/story/testing/testing';
export type { Meta, Preview, StoryObj } from '@storybook/react-vite';
