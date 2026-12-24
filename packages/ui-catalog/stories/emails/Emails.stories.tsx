/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';

import { inEnglish, languageOf } from '../language';
import { themeOf } from '../themeOf';
import { EmailPreview, type EmailPreviewProps } from './EmailPreview';

/**
 * The mails that an account sends: to confirm an address, to sign in, to say that something about
 * the account changed. Each one is a subject, the line that the list of mails shows, HTML and plain
 * text, written from one description, in English, Japanese and Chinese.
 *
 * - They are a sample to copy (`stories/emails/`), not a part of `@soroe/ui`: a mail program reads
 *   no CSS variables, so the tokens are written into each `style` as plain values
 * - The HTML is tables and inline styles, without pictures, scripts or web fonts. The dark colors
 *   are for the mail programs that follow `prefers-color-scheme`
 * - Every value that is put in (a name, an address, a link) is made harmless first, and a link that
 *   is not `https` on your own host stops the mail
 * - Each mail says what happened, the one thing to do, how long that works, and what to do when
 *   the mail is not expected
 *
 * Nothing here sends a mail. This page shows them in a frame; it is not a mail program.
 */
const meta: Meta<EmailPreviewProps> = {
  title: 'Examples/Account emails',
  component: EmailPreview,
  argTypes: { mail: { control: false }, language: { control: false } },
  render: (args, { globals }) => (
    // A key before the props: the mail starts again in the colors of the catalog when they change
    <EmailPreview
      key={themeOf(globals)}
      {...args}
      language={languageOf(globals)}
      dark={themeOf(globals) === 'dark'}
    />
  ),
};
export default meta;

type Story = StoryObj<EmailPreviewProps>;

/** A link to press once within a day, after signing up. */
export const ConfirmAddress: Story = { args: { mail: 'verifyEmail' } };

/**
 * A code to type in. It says not to tell the code to anyone, and what to do when nobody is signing
 * in. The code is not in the subject, which a locked phone shows.
 */
export const VerificationCode: Story = {
  args: { mail: 'signInCode' },
  play: inEnglish(async ({ canvas, userEvent }) => {
    await expect(canvas.getByText('Your verification code for Example App')).toBeVisible();
    const frame = canvas.getByTitle<HTMLIFrameElement>('The email');
    // The mail is put into its frame after the page is drawn
    await waitFor(() => expect(frame.contentDocument?.body.textContent).toContain('482913'));
    await expect(frame.contentDocument?.querySelector('script, img, form')).toBeNull();
    await userEvent.click(canvas.getByText('Text only'));
    await expect(canvas.getByRole('region', { name: 'Email as text' })).toHaveTextContent(
      'Verification code: 482913',
    );
  }),
};

/** Sent only when the address has an account. The page that asks for it says the same either way. */
export const ResetPassword: Story = { args: { mail: 'resetPassword' } };

/** Sent after the change, with the way to take the account back. */
export const PasswordChanged: Story = { args: { mail: 'passwordChanged' } };

/** When, from which device and roughly where. */
export const NewSignIn: Story = { args: { mail: 'newSignIn' } };

export const TwoStepOn: Story = { args: { mail: 'twoStepOn' } };

export const TwoStepOff: Story = { args: { mail: 'twoStepOff' } };

/**
 * The names of the inviter and the team come from somebody else, so they are plain text of a
 * limited length, and the button does not hold them.
 */
export const Invitation: Story = { args: { mail: 'invite' } };

/** To the new address. Until it is confirmed, the account keeps the old one. */
export const ConfirmNewAddress: Story = { args: { mail: 'changeEmail' } };

/**
 * To the old address, with a way to stop the change that still works after it. The new address is
 * shown only in part: the old one may belong to somebody else by now.
 */
export const AddressChanging: Story = { args: { mail: 'emailChanged' } };

/** The day it happens, and the way to stop it until then. */
export const DeletionPlanned: Story = { args: { mail: 'deleteScheduled' } };

export const AccountDeleted: Story = { args: { mail: 'deleted' } };

export const Welcome: Story = { args: { mail: 'welcome' } };

/** It says that a card number is never asked for by mail. */
export const PaymentFailed: Story = { args: { mail: 'paymentFailed' } };

/** What was paid, as a list. What an invoice must hold by law differs by country, and is not here. */
export const Receipt: Story = { args: { mail: 'receipt' } };
