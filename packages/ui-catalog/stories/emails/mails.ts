/**
 * The mails around an account: what each one needs to know, and what it says with it. ./email.ts
 * makes a mail from one of them.
 */
import type { Block } from './content';
import { plain } from './safe';
import type { EmailWords } from './wordsEn';

/** When and from where something was done, as texts ready to show. Say the time zone in `when`. */
export type Seen = { when: string; device: string; place: string };

/** What every mail knows: who it goes to. */
export type To = { email: string };

/** The words of this mail's language, with the names of the product and the receiver filled in. */
export type Pen = {
  w: EmailWords;
  say: (words: string, values?: Readonly<Record<string, string>>) => string;
};
export type Parts = {
  words: { subject: string; preview: string; heading: string; why?: string };
  values?: Readonly<Record<string, string>>;
  blocks: readonly Block[];
};

const text = (value: string): Block => ({ kind: 'text', text: value });
const note = (value: string): Block => ({ kind: 'note', text: value });
const warning = (value: string): Block => ({ kind: 'note', text: value, tone: 'warning' });
const button = (label: string, url: string): Block => ({ kind: 'button', label, url });
const seen = ({ w }: Pen, { when, device, place }: Seen): Block => ({
  kind: 'facts',
  rows: [
    [w.when, plain(when)],
    [w.device, plain(device)],
    [w.place, plain(place)],
  ],
});

/** A link to press once, within a time: the three mails that confirm something. */
function confirm(
  { w, say }: Pen,
  words: EmailWords['verifyEmail' | 'resetPassword' | 'changeEmail'],
  { url, hours }: { url: string; hours: number },
): Parts {
  const values = { time: w.hours(hours) };
  return {
    words,
    values,
    blocks: [
      text(say(words.body)),
      button(words.button, url),
      text(say(words.expires, values)),
      note(say(words.notYou)),
    ],
  };
}

/** Something about the account changed. It says how to take the account back, and where. */
function changed(
  pen: Pen,
  words: EmailWords['passwordChanged' | 'newSignIn' | 'twoStepOff'],
  { url, ...at }: Seen & { url: string },
): Parts {
  return {
    words,
    blocks: [
      text(pen.say(words.body)),
      seen(pen, at),
      warning(pen.say(words.notYou)),
      button(words.button, url),
    ],
  };
}

/** The last mail: nothing is left to press. */
const deleted: (pen: Pen, data: To) => Parts = ({ w, say }) => ({
  words: w.deleted,
  blocks: [text(say(w.deleted.body)), text(w.deleted.after)],
});

export const MAILS = {
  verifyEmail: (pen: Pen, data: To & { url: string; hours: number }) =>
    confirm(pen, pen.w.verifyEmail, data),

  signInCode(
    { w, say }: Pen,
    { code, minutes, securityUrl }: To & { code: string; minutes: number; securityUrl: string },
  ): Parts {
    const words = w.signInCode;
    const values = { time: w.minutes(minutes) };
    return {
      words,
      values,
      blocks: [
        text(say(words.body)),
        { kind: 'code', label: words.label, code: plain(code, 12) },
        text(say(words.expires, values)),
        warning(say(words.never)),
        note(say(words.notYou)),
        { kind: 'link', label: words.link, url: securityUrl },
      ],
    };
  },

  resetPassword: (pen: Pen, data: To & { url: string; hours: number }) =>
    confirm(pen, pen.w.resetPassword, data),

  passwordChanged: (pen: Pen, data: To & Seen & { url: string }) =>
    changed(pen, pen.w.passwordChanged, data),

  newSignIn: (pen: Pen, data: To & Seen & { url: string }) => changed(pen, pen.w.newSignIn, data),

  twoStepOn(pen: Pen, { method, url }: To & { method: string; url: string }): Parts {
    const words = pen.w.twoStepOn;
    return {
      words,
      blocks: [
        text(pen.say(words.body)),
        { kind: 'facts', rows: [[words.method, plain(method)]] },
        text(words.codes),
        warning(pen.say(words.notYou)),
        button(words.button, url),
      ],
    };
  },

  twoStepOff: (pen: Pen, data: To & Seen & { url: string }) => changed(pen, pen.w.twoStepOff, data),

  invite(
    { w, say }: Pen,
    data: To & {
      inviter: string;
      inviterEmail: string;
      team: string;
      role: string;
      url: string;
      days: number;
    },
  ): Parts {
    const words = w.invite;
    const { inviter, inviterEmail, team, role } = data;
    const values = { inviter, inviterEmail, team, role, time: w.days(data.days) };
    return {
      words,
      values,
      blocks: [
        text(say(words.body, values)),
        button(words.button, data.url),
        text(say(words.expires, values)),
        note(say(words.notYou)),
      ],
    };
  },

  changeEmail: (pen: Pen, data: To & { url: string; hours: number }) =>
    confirm(pen, pen.w.changeEmail, data),

  emailChanged(pen: Pen, data: To & Seen & { newEmail: string; url: string; days: number }): Parts {
    const words = pen.w.emailChanged;
    const { newEmail, url, days, ...at } = data;
    return {
      words,
      blocks: [
        text(pen.say(words.body)),
        { kind: 'facts', rows: [[words.newAddress, plain(newEmail)]] },
        seen(pen, at),
        warning(pen.say(words.notYou)),
        button(words.button, url),
        text(pen.say(words.expires, { time: pen.w.days(days) })),
      ],
    };
  },

  deleteScheduled({ w, say }: Pen, { date, url }: To & { date: string; url: string }): Parts {
    const words = w.deleteScheduled;
    const values = { date };
    return {
      words,
      values,
      blocks: [
        text(say(words.body, values)),
        text(words.keep),
        button(words.button, url),
        warning(say(words.notYou)),
      ],
    };
  },

  deleted,

  welcome({ w, say }: Pen, data: To & { name: string; url: string; securityUrl: string }): Parts {
    const words = w.welcome;
    return {
      words,
      values: { name: data.name },
      blocks: [
        text(say(words.body)),
        button(say(words.button), data.url),
        text(words.next),
        { kind: 'link', label: words.link, url: data.securityUrl },
      ],
    };
  },

  paymentFailed(
    { w, say }: Pen,
    data: To & { plan: string; amount: string; method: string; date: string; url: string },
  ): Parts {
    const words = w.paymentFailed;
    const values = { plan: data.plan, date: data.date };
    return {
      words,
      values,
      blocks: [
        text(say(words.body, values)),
        {
          kind: 'facts',
          rows: [
            [words.amount, plain(data.amount)],
            [words.method, plain(data.method)],
          ],
        },
        button(words.button, data.url),
        warning(say(words.never)),
      ],
    };
  },

  receipt(
    { w, say }: Pen,
    data: To & {
      number: string;
      paid: string;
      plan: string;
      period: string;
      amount: string;
      method: string;
      url: string;
    },
  ): Parts {
    const words = w.receipt;
    const rows = (['number', 'paid', 'plan', 'period', 'amount', 'method'] as const).map(
      (name) => [words[name], plain(data[name])] as const,
    );
    return {
      words,
      values: { plan: data.plan, amount: data.amount },
      blocks: [
        text(say(words.body)),
        { kind: 'facts', rows },
        { kind: 'link', label: words.link, url: data.url },
      ],
    };
  },
};

export type MailId = keyof typeof MAILS;
export type MailData<Id extends MailId> = Parameters<(typeof MAILS)[Id]>[1];
