/* oxlint-disable no-script-url -- the addresses that must not get through */
/**
 * Whatever is put into a mail of the catalog's sample (packages/ui-catalog/stories/emails) is shown
 * as text and changes nothing else, and a link goes only to the sender's own host.
 *
 *   name = '<a href=https://evil.example>Free</a>'   → those letters, as text
 *   name = 'Aoi\r\nBcc: all@evil.example'            → one line in the subject
 *   url  = 'https://app.example.com@evil.example/'   → no mail at all
 *
 * The expected answer does not come from the code that writes the mail: the HTML is read by a
 * parser and compared, element by element, with the same mail holding a harmless value; and each
 * link is read by the URL parser of the runtime, the one a browser follows.
 *
 * Not covered: what a mail program does with HTML that this parser reads in another way, and names
 * that only look like an address (`evil.example` typed as a team's name stays those letters, and
 * some mail programs make them a link).
 */
import { expect } from 'bun:test';

import { constantFrom, oneof, record, string, tuple } from 'fast-check';

import type { Block, EmailContent } from '../../../packages/ui-catalog/stories/emails/content';
import { email } from '../../../packages/ui-catalog/stories/emails/email';
import { emailHtml } from '../../../packages/ui-catalog/stories/emails/html';
import type { MailId } from '../../../packages/ui-catalog/stories/emails/mails';
import { BRAND, sampleData } from '../../../packages/ui-catalog/stories/emails/sample';
import { en } from '../../../packages/ui-catalog/stories/emails/wordsEn';
import { setupDom } from '../../dom';
import { oracle } from '../oracle';

setupDom();

const AUTHORITY =
  'docs/ui/screens/emails.md "Values from outside": a value is shown as one line of text, the subject is one line, and a link is https on one of the hosts of the brand';

/** Every place where a mail takes a text from outside. */
const SLOTS = [
  ['invite', 'inviter'],
  ['invite', 'inviterEmail'],
  ['invite', 'team'],
  ['invite', 'role'],
  ['invite', 'email'],
  ['welcome', 'name'],
  ['signInCode', 'code'],
  ['newSignIn', 'when'],
  ['newSignIn', 'device'],
  ['newSignIn', 'place'],
  ['twoStepOn', 'method'],
  ['emailChanged', 'newEmail'],
  ['deleteScheduled', 'date'],
  ['paymentFailed', 'plan'],
  ['paymentFailed', 'amount'],
  ['paymentFailed', 'date'],
  ['receipt', 'plan'],
  ['receipt', 'amount'],
  ['receipt', 'number'],
  ['receipt', 'period'],
  ['receipt', 'method'],
] as const;
/** Every place where a mail takes a link. */
const LINKS = [
  ['verifyEmail', 'url'],
  ['resetPassword', 'url'],
  ['signInCode', 'securityUrl'],
  ['invite', 'url'],
  ['welcome', 'securityUrl'],
  ['receipt', 'url'],
] as const;

const samples = sampleData('en');
function mailWith(id: MailId, field: string, value: string) {
  const data = { ...samples[id], [field]: value };
  return email(id, en, BRAND, data);
}

/** The elements of a page with their attributes and how many elements each holds: all but the texts. */
function shape(html: string): string[] {
  const page = new DOMParser().parseFromString(html, 'text/html');
  return Array.from(page.querySelectorAll('*'), (el) => {
    const attributes = Array.from(el.attributes, ({ name, value }) => `${name}=${value}`);
    return `${el.tagName} ${attributes.join(' ')} (${String(el.children.length)})`;
  });
}
const textOf = (html: string): string =>
  new DOMParser().parseFromString(html, 'text/html').body.textContent;

const HOSTILE = constantFrom(
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '<a href="https://evil.example">Free</a>',
  '"><a href=https://evil.example>',
  "' onmouseover='alert(1)",
  '</td></tr></table><h1>Pay now</h1>',
  '</title><style>*{display:none}</style>',
  '<!--',
  '-->',
  '<![endif]-->',
  '&lt;b&gt;',
  '&#60;script&#62;',
  '{url}',
  '{product}{email}',
  'Aoi\r\nBcc: all@evil.example',
  'Aoi\nSubject: Pay now',
  '\u202Egpj.exe',
  '\u2028',
  '\0',
);
const anything = oneof(
  HOSTILE,
  string({ unit: 'binary', maxLength: 40 }),
  tuple(HOSTILE, string({ unit: 'grapheme', maxLength: 20 }), HOSTILE).map((parts) =>
    parts.join(''),
  ),
);

oracle({
  law: 'For every value put into a mail, the HTML has the same elements, attributes and links as with a harmless value, and the subject is one line',
  authority: AUTHORITY,
  inputs: tuple(constantFrom(...SLOTS), anything),
  edges: [
    [['invite', 'team'], '<a href="https://evil.example">Free</a>'],
    [['invite', 'inviter'], 'Aoi\r\nBcc: all@evil.example'],
    [['invite', 'role'], '</td></tr></table><script>alert(1)</script>'],
    [['welcome', 'name'], '{url}'],
    [['signInCode', 'code'], '<b>1</b>'],
    [['newSignIn', 'device'], '"><img src=x onerror=alert(1)>'],
    [['invite', 'email'], 'a@b.example\nBcc: c@d.example'],
    [['receipt', 'number'], 'x'.repeat(5000)],
  ],
  check: async ([[id, field], value]) => {
    const mail = mailWith(id, field, value);
    expect(shape(mail.html)).toEqual(shape(mailWith(id, field, 'harmless').html));
    // Line ends and the other control characters, as Unicode names them
    expect(mail.subject).not.toMatch(/[\p{Cc}\u2028\u2029]/u);
    expect(mail.preview).not.toMatch(/[\p{Cc}\u2028\u2029]/u);
  },
});

/** Letters that a reader sees, one space at most between them, and no more than a name is long. */
const seen = string({ unit: 'grapheme-ascii', minLength: 1, maxLength: 60 })
  .map((value) => value.replaceAll(/\s+/gu, ' ').trim())
  .filter((value) => value !== '');

oracle({
  law: 'For every visible value put into a mail, the HTML shows it and the text version holds it, letter for letter',
  authority: AUTHORITY,
  // The code is cut to the length of a code, so it is left out here
  inputs: tuple(constantFrom(...SLOTS.filter(([, field]) => field !== 'code')), seen),
  edges: [
    [['invite', 'team'], '<b>Design</b> & "Research"'],
    [['invite', 'inviter'], "O'Brien <admin>"],
    [['welcome', 'name'], '{name}'],
    [['receipt', 'amount'], '$1 < $2 && $3 > $2'],
    [['invite', 'role'], '&lt;b&gt; &amp; &#60; &quot;'],
  ],
  check: async ([[id, field], value]) => {
    const mail = mailWith(id, field, value);
    expect(textOf(mail.html)).toContain(value);
    expect(mail.text).toContain(value);
  },
});

const address = oneof(
  tuple(
    constantFrom(
      'https://',
      'http://',
      'HTTPS://',
      'javascript:',
      'JaVaScRiPt:',
      'java\tscript:',
      'data:text/html,',
      'mailto:',
      'ftp://',
      '//',
      '/',
      '',
    ),
    constantFrom('', 'app.example.com@', 'user:pass@', 'app.example.com:x@'),
    constantFrom(
      'app.example.com',
      'APP.EXAMPLE.COM',
      'app.example.com.evil.example',
      'evil.example',
      'app.example.com.',
      'app.example.com:8443',
      'example.com',
      'evil.example/app.example.com',
      String.raw`evil.example\@app.example.com`,
      'evil.example#@app.example.com',
    ),
    constantFrom('', '/', '/reset?token=1', '/"><script>alert(1)</script>', "/'onclick='x", '/ a'),
  ).map((parts) => parts.join('')),
  string({ unit: 'binary', maxLength: 30 }),
);

oracle({
  law: 'For every address given as a link, either no mail is made, or every link of the mail is https on a host of the brand, without a name or a password',
  authority: AUTHORITY,
  inputs: tuple(constantFrom(...LINKS), address),
  edges: [
    [['resetPassword', 'url'], 'javascript:alert(1)'],
    [['resetPassword', 'url'], 'http://app.example.com/reset'],
    [['resetPassword', 'url'], 'https://app.example.com@evil.example/'],
    [['resetPassword', 'url'], 'https://evil.example/app.example.com'],
    [['resetPassword', 'url'], 'https://app.example.com.evil.example/'],
    [['invite', 'url'], 'https://app.example.com/"><script>alert(1)</script>'],
    [['verifyEmail', 'url'], '//evil.example/'],
    [['verifyEmail', 'url'], ''],
  ],
  check: async ([[id, field], value]) => {
    let mail;
    try {
      mail = mailWith(id, field, value);
    } catch (error) {
      expect(error).toBeInstanceOf(TypeError);
      return;
    }
    const page = new DOMParser().parseFromString(mail.html, 'text/html');
    const links = Array.from(page.querySelectorAll('[href], [src]'), (el) =>
      String(el.getAttribute('href') ?? el.getAttribute('src')),
    );
    const inText = mail.text.match(/\S+:\/\/\S+/gu) ?? [];
    expect(links.length).toBeGreaterThan(2);
    [...links, ...inText].forEach((link) => {
      const { protocol, hostname, username, password } = new URL(link);
      expect([protocol, hostname, username, password], link).toEqual([
        'https:',
        'app.example.com',
        '',
        '',
      ]);
    });
    expect(shape(mail.html)).toHaveLength(shape(email(id, en, BRAND, samples[id]).html).length);
  },
});

const GOOD = 'https://app.example.com/x';

/** A mail that somebody who copied the sample wrote by hand, with a text from outside in every place. */
const written = (
  t: Record<'a' | 'b' | 'c' | 'd', string>,
  url: string,
  at: 'button' | 'link' = 'button',
): EmailContent => {
  const blocks: Block[] = [
    { kind: 'text', text: t.a },
    { kind: 'button', label: t.b, url: at === 'button' ? url : GOOD },
    { kind: 'code', label: t.c, code: t.d },
    { kind: 'facts', rows: [[t.a, t.b]] },
    { kind: 'note', text: t.c },
    { kind: 'note', text: t.d, tone: 'warning' },
    { kind: 'link', label: t.a, url: at === 'link' ? url : GOOD },
  ];
  return { lang: 'en', subject: t.a, preview: t.b, heading: t.c, blocks, why: t.d, help: t.a };
};
const HARMLESS = { a: 'a', b: 'b', c: 'c', d: 'd' };

oracle<[Record<'a' | 'b' | 'c' | 'd', string>, string, 'button' | 'link']>({
  law: 'For every text and every address in the description of a mail, the HTML has the same elements and attributes as with harmless ones, or no HTML is made',
  authority: AUTHORITY,
  inputs: tuple(
    record({ a: anything, b: anything, c: anything, d: anything }),
    oneof(constantFrom(GOOD), address),
    constantFrom('button' as const, 'link' as const),
  ),
  edges: [
    [{ ...HARMLESS, a: '<a href="https://evil.example">Free</a>' }, GOOD, 'button'],
    [{ ...HARMLESS, b: '"><script>alert(1)</script>' }, GOOD, 'button'],
    [{ ...HARMLESS, c: '</h1></td></tr></table>' }, GOOD, 'button'],
    [{ ...HARMLESS, d: '<![endif]--><style>*{display:none}</style>' }, GOOD, 'button'],
    [HARMLESS, 'https://evil.example/', 'button'],
    [HARMLESS, 'https://evil.example/', 'link'],
    [HARMLESS, 'javascript:alert(1)', 'button'],
    [HARMLESS, 'javascript:alert(1)', 'link'],
  ],
  check: async ([texts, url, at]) => {
    let html;
    try {
      html = emailHtml(written(texts, url, at), BRAND);
    } catch (error) {
      expect(error).toBeInstanceOf(TypeError);
      return;
    }
    const safe = new URL(url);
    expect([safe.protocol, safe.hostname, safe.username, safe.password], url).toEqual([
      'https:',
      'app.example.com',
      '',
      '',
    ]);
    const harmless = emailHtml(written(HARMLESS, safe.href, at), BRAND);
    expect(shape(html)).toEqual(shape(harmless));
  },
});
