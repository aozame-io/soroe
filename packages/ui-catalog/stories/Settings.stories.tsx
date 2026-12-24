/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';

import { inEnglish } from './language';
import { Settings } from './settings/settingsApp';

/**
 * The settings of an account and its team, made of the components alone: copy the files of
 * `stories/settings/` and put your requests where `later` is. A wide window has the pages at the
 * side; a phone starts with their list. Settings that work at once and settings that are saved with
 * a button are on different pages.
 */
const meta: Meta<typeof Settings> = { title: 'Examples/Account settings', component: Settings };
export default meta;

type Story = StoryObj<typeof Settings>;

/** Saved with a button: change the name, and the bar appears. */
export const Profile: Story = {
  args: { page: 'profile' },
  play: inEnglish(async ({ canvas, userEvent }) => {
    const name = canvas.getByRole('textbox', { name: /^Name/u });
    await expect(canvas.queryByRole('button', { name: 'Save' })).toBeNull();
    await userEvent.type(name, ' K.');
    await expect(canvas.getByRole('button', { name: 'Save' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Reset' }));
    await expect(name).toHaveValue('Aoi Tanaka');
    await expect(canvas.queryByRole('button', { name: 'Save' })).toBeNull();
  }),
};
export const Account: Story = { args: { page: 'account' } };
/** Works at once: no button, no bar. */
export const Appearance: Story = { args: { page: 'appearance' } };
export const Notifications: Story = { args: { page: 'notifications' } };
export const Security: Story = { args: { page: 'security' } };
export const Privacy: Story = { args: { page: 'privacy' } };
export const Members: Story = { args: { page: 'members' } };
export const Billing: Story = { args: { page: 'billing' } };
export const ApiKeys: Story = { args: { page: 'keys' } };
/** What a phone starts with. In a wide window the list is at the side. */
export const PageList: Story = {
  args: { page: 'list' },
  globals: { viewport: { value: 'mobile1' } },
};
export const Loading: Story = { args: { state: 'loading' } };
export const LoadFailed: Story = { args: { state: 'failed' } };
/** Nothing can be changed while it is saved, and the button waits. */
export const Saving: Story = { args: { saving: true } };
/** The bar says why, and what was typed stays. */
export const SaveFailed: Story = {
  args: { edited: true, fails: true },
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent(/Could not save/u);
    await expect(canvas.getByRole('textbox', { name: /^Name/u })).toHaveValue('Aoi T.');
  }),
};
/** Going to another page with something unsaved asks first. */
export const LeaveUnsaved: Story = {
  args: { edited: true },
  play: inEnglish(async ({ canvas, userEvent }) => {
    // A narrow window has no list beside the page: the way out is the link back to the list
    const away =
      canvas.queryByRole('link', { name: 'Account' }) ??
      canvas.getByRole('link', { name: 'Settings' });
    await userEvent.click(away);
    await expect(
      await canvas.findByRole('heading', { name: 'Leave without saving?' }),
    ).toBeVisible();
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent('Profile');
  }),
};
/** What cannot be undone: the address has to be typed. */
export const DeleteAccount: Story = { args: { page: 'account', open: 'delete-account' } };
/** Shown once: it closes only after the box is ticked. */
export const NewApiKey: Story = {
  args: { page: 'keys', shown: true, open: 'new-key' },
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'All done' }));
    await expect(canvas.getByRole('alert')).toHaveTextContent(/Copy the key first/u);
  }),
};
export const BackupCodes: Story = { args: { page: 'security', setup: 'keep', open: 'two-step' } };
