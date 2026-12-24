/**
 * A mail around an account, as a subject, the line a list of mails shows, HTML and plain text.
 *
 *   const mail = email('resetPassword', en, brand, { email, url, hours: 1 });
 *   send({ to: email, subject: mail.subject, html: mail.html, text: mail.text });
 *
 * Copy this folder and change the words (./wordsEn.ts and the others), the colors (./theme.ts) and
 * the list of mails (./mails.ts). Nothing here sends a mail.
 */
import type { Brand, Email, EmailContent } from './content';
import { emailHtml } from './html';
import { MAILS, type MailData, type MailId, type Parts, type Pen } from './mails';
import { fill } from './safe';
import { emailText } from './text';
import type { EmailWords } from './wordsEn';

/** What the mail says, before it is drawn. */
function emailContent<Id extends MailId>(
  id: Id,
  w: EmailWords,
  brand: Brand,
  data: MailData<Id>,
): EmailContent {
  const base = { product: brand.name, email: data.email };
  const say: Pen['say'] = (words, values) => fill(words, { ...base, ...values });
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the mail is chosen by its name, so its data is the data of that mail
  const write = MAILS[id] as (pen: Pen, data: MailData<Id>) => Parts;
  const { words, values, blocks } = write({ w, say }, data);
  return {
    lang: w.lang,
    subject: say(words.subject, values),
    preview: say(words.preview, values),
    heading: say(words.heading, values),
    blocks,
    why: say(words.why ?? w.why, values),
    help: w.help,
  };
}

/** The mail, ready to hand to whatever sends it. */
export function email<Id extends MailId>(
  id: Id,
  w: EmailWords,
  brand: Brand,
  data: MailData<Id>,
): Email {
  const content = emailContent(id, w, brand, data);
  return {
    subject: content.subject,
    preview: content.preview,
    html: emailHtml(content, brand),
    text: emailText(content, brand),
  };
}
