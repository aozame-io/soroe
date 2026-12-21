// Maps the soroe story imports onto Storybook so the story files stay byte-identical.
import { fn as sbFn, waitFor as sbWaitFor } from 'storybook/test';
export const fn = sbFn;
export const waitFor = sbWaitFor;
export { assert, find, type, sleep } from '../node_modules/soroe/src/testing';
export type { Meta, StoryObj } from '@storybook/react-vite';
