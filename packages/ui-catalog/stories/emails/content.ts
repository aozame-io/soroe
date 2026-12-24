/**
 * What a mail says, apart from how it is drawn. The HTML (./html.ts) and the text version
 * (./text.ts) are both written from this, so that the two always say the same.
 *
 * Every text here is plain text: the one who draws it makes it safe.
 */
export type Block =
  /** A paragraph. */
  | { kind: 'text'; text: string }
  /** The one thing to press. The address is also written out below it. */
  | { kind: 'button'; label: string; url: string }
  /** A code to type in, in large letters. */
  | { kind: 'code'; label: string; code: string }
  /** What happened: when, from which device, how much. */
  | { kind: 'facts'; rows: readonly (readonly [label: string, value: string])[] }
  /** What to do when the mail is not expected. In its own box, so that it is not skipped. */
  | { kind: 'note'; text: string; tone?: 'warning' }
  /** A link of less weight than the button. */
  | { kind: 'link'; label: string; url: string };

export type EmailContent = {
  /** `en`, `ja`, `zh-Hans`: the `lang` of the HTML, and the fonts. */
  lang: string;
  subject: string;
  /** What the list of mails shows after the subject. */
  preview: string;
  heading: string;
  blocks: readonly Block[];
  /** Below the card, in small letters: why this mail came. */
  why: string;
  /** Before the link to the help pages. */
  help: string;
};

/** Who sends the mails. */
export type Brand = {
  /** Shown at the top as text: it is there without pictures too. */
  name: string;
  /** Where the name leads. */
  url: string;
  /** Links may only go to these hosts. Leave it out to allow every `https` address. */
  hosts?: readonly string[];
  /** The page with help, for the foot of each mail. */
  helpUrl: string;
  /** The postal address or the legal name, where the law asks for one. */
  address?: string;
};

/** A mail as it is handed to the one who sends it. */
export type Email = {
  subject: string;
  preview: string;
  html: string;
  text: string;
};
