// Maps the soroe story imports onto Storybook so the story files stay byte-identical.
// (Imported, then exported: Storybook rewrites `storybook/test` imports to a global and can't re-export one.)
import { sb as sbSb } from 'storybook/test';

export const sb = sbSb;
export type { Meta, Preview, StoryObj } from '@storybook/react-vite';
