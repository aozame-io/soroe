/** @jsxImportSource #jsx */
import { DiffViewer, type DiffViewerProps } from '@soroe/code/preact';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';

import { inEnglish } from './language';
import { BUTTON } from './sampleCode';
import { AFTER, PATCH } from './sampleDiffs';

/**
 * What changed between two texts, in the colors of the language.
 *
 * - Give it the two texts, or in `patch` what `git diff` wrote
 * - The user chooses between one column and two. Where there is no room for two it stays with one
 * - Lines that did not change are folded. A patch does not have them, so there it says where a piece begins
 * - The changed words of a line are marked, unless the line is a different one altogether
 * - The signs and numbers are not copied, and side by side only the side where the selection began is.
 *   Screen readers hear “Added” and “Removed” before the lines
 */
const meta: Meta<DiffViewerProps> = {
  title: 'Code/DiffViewer',
  component: DiffViewer,
  args: { before: BUTTON, after: AFTER, name: 'src/SaveButton.tsx' },
  argTypes: {
    before: { control: false },
    after: { control: false },
    patch: { control: false },
    gutter: { control: false },
    actions: { control: false },
  },
};
export default meta;

type Story = StoryObj<DiffViewerProps>;

export const Default: Story = {
  play: inEnglish(async ({ canvas, canvasElement, userEvent }) => {
    await expect(canvas.getByRole('group', { name: 'src/SaveButton.tsx' })).toBeVisible();
    await expect(canvas.getByText('Lines added: 9, removed: 5')).toBeInTheDocument();
    const lines = (): number => canvasElement.querySelectorAll('[data-line]').length;
    const before = lines();
    const [fold] = canvas.getAllByRole('button', { name: /unchanged lines/u });
    if (fold === undefined) throw new Error('nothing is folded');
    await userEvent.click(fold);
    await waitFor(() => expect(lines()).toBeGreaterThan(before));
  }),
};

export const SideBySide: Story = { args: { defaultView: 'split' } };

/** The output of `git diff`, with a changed file, a new one, one that moved, one that is gone and a picture. */
export const APatch: Story = {
  args: { before: undefined, after: undefined, patch: PATCH, name: undefined },
};

export const NoChanges: Story = { args: { after: BUTTON } };
