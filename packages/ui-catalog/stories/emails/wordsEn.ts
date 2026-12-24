/**
 * What the mails say, in English. `{names}` are filled in by ./mails.ts.
 *
 * Each mail says what happened, the one thing to do, how long that works, and what to do when the
 * mail is not expected. None asks for a password, a code or a card number in reply.
 */
const plural = (count: number, one: string, many: string): string =>
  `${String(count)} ${count === 1 ? one : many}`;

export const en = {
  lang: 'en',
  minutes: (count: number): string => plural(count, 'minute', 'minutes'),
  hours: (count: number): string => plural(count, 'hour', 'hours'),
  days: (count: number): string => plural(count, 'day', 'days'),
  when: 'When',
  device: 'Device',
  place: 'Place (roughly)',
  help: 'Replies to this mail are not read. You can find help here:',
  why: 'This mail was sent to {email} because it is the address of an account at {product}.',

  verifyEmail: {
    subject: 'Confirm your email address for {product}',
    preview: 'Press the button within {time} to finish signing up.',
    heading: 'Confirm your email address',
    body: 'Thank you for signing up for {product}. Press the button below to confirm that this address is yours.',
    button: 'Confirm email address',
    expires: 'The link works for {time}, and only once.',
    notYou:
      'If you did not sign up, you can ignore this mail. No account is made with this address unless it is confirmed.',
    why: 'This mail was sent to {email} because someone signed up for {product} with this address.',
  },
  signInCode: {
    subject: 'Your verification code for {product}',
    preview: 'The code works for {time}. Do not tell it to anyone.',
    heading: 'Your verification code',
    body: 'Type this code into the page where you are signing in to {product}.',
    label: 'Verification code',
    expires: 'The code works for {time}, and only once.',
    never:
      'Do not tell this code to anyone. {product} never asks for it by phone, by chat or by mail.',
    notYou:
      'If you are not signing in right now, someone else may know your password. Do not type the code anywhere, and change your password.',
    link: 'Change your password',
  },
  resetPassword: {
    subject: 'Reset your password for {product}',
    preview: 'Press the button within {time} to choose a new password.',
    heading: 'Reset your password',
    body: 'We were asked to reset the password of your {product} account. Press the button below to choose a new one.',
    button: 'Choose a new password',
    expires: 'The link works for {time}, and only once.',
    notYou:
      'If you did not ask for this, you can ignore this mail. Your password stays as it is, and nobody can change it without this link.',
  },
  passwordChanged: {
    subject: 'Your password for {product} was changed',
    preview: 'If this was you, there is nothing to do.',
    heading: 'Your password was changed',
    body: 'The password of your {product} account was changed. If this was you, there is nothing to do.',
    notYou:
      'If you did not change it, someone else may be using your account. Reset your password now. That also signs out every device.',
    button: 'Reset your password',
  },
  newSignIn: {
    subject: 'New sign-in to {product}',
    preview: 'A device we have not seen before signed in to your account.',
    heading: 'New sign-in to your account',
    body: 'A device we have not seen before signed in to your {product} account. If this was you, there is nothing to do.',
    notYou:
      'If this was not you, change your password now, then sign out the devices you do not know.',
    button: 'Check your devices',
  },
  twoStepOn: {
    subject: 'Two-step verification is on for {product}',
    preview: 'From now on, signing in needs your password and a second step.',
    heading: 'Two-step verification is on',
    body: 'From now on, signing in to your {product} account needs your password and a second step.',
    method: 'Second step',
    codes:
      'Keep your backup codes in a safe place. They let you sign in when you do not have your device.',
    notYou:
      'If you did not turn this on, someone else may be using your account. Reset your password now.',
    button: 'Check your security settings',
  },
  twoStepOff: {
    subject: 'Two-step verification is off for {product}',
    preview: 'Your account is now protected by its password alone.',
    heading: 'Two-step verification is off',
    body: 'Two-step verification was turned off for your {product} account. It is now protected by its password alone.',
    notYou:
      'If you did not turn this off, someone else may be using your account. Reset your password now, then turn two-step verification on again.',
    button: 'Check your security settings',
  },
  invite: {
    subject: '{inviter} invited you to {team} on {product}',
    preview: 'Press the button within {time} to join.',
    heading: 'You are invited to {team}',
    body: '{inviter} ({inviterEmail}) invited you to join {team} on {product} as {role}.',
    button: 'Accept the invitation',
    expires: 'The invitation works for {time}.',
    notYou:
      'If you do not know who sent this, you can ignore this mail. Nothing happens unless you press the button.',
    why: 'This mail was sent to {email} because a member of {team} wrote this address into an invitation.',
  },
  changeEmail: {
    subject: 'Confirm your new email address for {product}',
    preview: 'Press the button within {time} to use this address for your account.',
    heading: 'Confirm your new email address',
    body: 'You asked to change the email address of your {product} account to this one. Press the button below to confirm it.',
    button: 'Confirm new address',
    expires:
      'The link works for {time}, and only once. Until it is confirmed, your account keeps its old address.',
    notYou: 'If you did not ask for this, you can ignore this mail. Nothing changes.',
    why: 'This mail was sent to {email} because someone asked to use this address for an account at {product}.',
  },
  emailChanged: {
    subject: 'The email address of your {product} account is being changed',
    preview: 'If this was you, there is nothing to do.',
    heading: 'Your email address is being changed',
    body: 'Someone asked to change the email address of your {product} account. Once the new address is confirmed, mails such as this one go there, and you sign in with it.',
    newAddress: 'New address',
    notYou:
      'If you did not ask for this, someone else may be using your account. Stop the change now, then reset your password.',
    button: 'Stop the change',
    expires: 'The button works for {time}, also after the new address has been confirmed.',
  },
  deleteScheduled: {
    subject: 'Your {product} account will be deleted on {date}',
    preview: 'Until then you can stop it.',
    heading: 'Your account will be deleted',
    body: 'You asked us to delete your {product} account. On {date}, the account and what is in it are deleted, and cannot be brought back.',
    keep: 'Until then, you can stop this and keep your account.',
    button: 'Keep my account',
    notYou:
      'If you did not ask for this, someone else may be using your account. Stop the deletion, then reset your password.',
  },
  deleted: {
    subject: 'Your {product} account was deleted',
    preview: 'The account and what was in it are gone.',
    heading: 'Your account was deleted',
    body: 'As you asked, your {product} account and what was in it were deleted. They cannot be brought back.',
    after:
      'This is the last mail about this account. You can sign up again with the same address at any time.',
    why: 'This mail was sent to {email} because it was the address of the deleted account.',
  },
  welcome: {
    subject: 'Welcome to {product}',
    preview: 'Your account is ready.',
    heading: 'Welcome, {name}',
    body: 'Your {product} account is ready. You sign in with {email}.',
    next: 'A good first step is to turn on two-step verification, so that a password alone is not enough to get into your account.',
    button: 'Open {product}',
    link: 'Turn on two-step verification',
  },
  paymentFailed: {
    subject: 'We could not take the payment for {product}',
    preview: 'Check your payment method by {date} to keep your plan.',
    heading: 'The payment did not go through',
    body: 'We could not take the payment for your {plan} plan. We try again on {date}. To keep the plan, check your payment method before then.',
    amount: 'Amount',
    method: 'Payment method',
    button: 'Check payment method',
    never:
      'We never ask for a card number by mail or by phone. Type it only on the page that this button opens, or open {product} yourself and go to its billing settings.',
  },
  receipt: {
    subject: 'Your receipt from {product}',
    preview: '{amount} for the {plan} plan.',
    heading: 'Thank you for your payment',
    body: 'We received your payment. Here is what it was for.',
    number: 'Receipt number',
    paid: 'Paid on',
    plan: 'Plan',
    period: 'Period',
    amount: 'Amount',
    method: 'Payment method',
    link: 'See all receipts',
  },
};

export type EmailWords = typeof en;
