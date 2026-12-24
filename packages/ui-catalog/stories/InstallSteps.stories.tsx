/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { InstallSteps, type InstallStepsProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * How to put a web app on the home screen or in the Dock, where the browser has it only in a menu.
 *
 * - For any browser on an iPhone or iPad (`ios`), and for Safari on a Mac (`mac`). No page can open that menu itself
 * - A page that opened inside another app, such as a messenger, usually cannot be installed: `browser` says how to open it in the browser
 * - Chrome and Edge ask by themselves when the app calls them: there a `Button` is enough
 * - The steps name the menus as the device does, in the language of the `UiProvider`
 * - Put it in a `Dialog` that a button opens. "Examples / Installable app" shows it with a hint
 */
const meta: Meta<InstallStepsProps> = {
  title: 'Components/InstallSteps',
  component: InstallSteps,
  args: { way: 'ios' },
};
export default meta;

export const Default: StoryObj<InstallStepsProps> = {
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(3);
    await expect(canvas.getByText(/Add to Home Screen/u)).toBeVisible();
  }),
};
export const OnAMac: StoryObj<InstallStepsProps> = { args: { way: 'mac' } };
/** The page opened inside another app. The names in the menu differ from app to app. */
export const InsideAnotherApp: StoryObj<InstallStepsProps> = {
  args: { way: 'browser' },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByText(/Open in external browser/u)).toBeVisible();
  }),
};
