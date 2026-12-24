/**
 * The mail as HTML that mail programs can draw: tables for the layout, every style written on its
 * element, no pictures, no script and no web font.
 *
 * - The light colors are in the `style` attributes, so they are there when a program drops `<style>`
 * - The dark colors are in one `<style>`, for programs that follow `prefers-color-scheme`
 * - The card is as wide as a narrow window and no wider than `SIZES.width`
 * - Corners are round where the program draws round corners, and square elsewhere
 */
import type { Block, Brand, EmailContent } from './content';
import { escapeHtml as e, safeUrl } from './safe';
import { DARK, fontOf, LIGHT, MONO, SIZES as S, type EmailColors } from './theme';

const C = LIGHT;

/** A table that only lays things out: a screen reader does not read it as a table of data. */
const TABLE = 'role="presentation" cellpadding="0" cellspacing="0" border="0"';

/** The class that gets the dark colors, and the light ones written in place. */
const paint = {
  bg: `class="e-bg" bgcolor="${C.bg}"`,
  card: `class="e-card e-pad" bgcolor="${C.surface}"`,
  box: `class="e-box" bgcolor="${C.box}"`,
  warn: `class="e-warn" bgcolor="${C.warningSoft}"`,
  button: `class="e-button" bgcolor="${C.accent}"`,
};

const darkCss = (d: EmailColors): string =>
  [
    `.e-bg{background-color:${d.bg}!important}`,
    `.e-card{background-color:${d.surface}!important;border-color:${d.border}!important}`,
    `.e-box{background-color:${d.box}!important}`,
    `.e-warn{background-color:${d.warningSoft}!important}`,
    `.e-warn-text{color:${d.warning}!important}`,
    `.e-text{color:${d.text}!important}`,
    `.e-muted{color:${d.muted}!important}`,
    `.e-link{color:${d.accent}!important}`,
    `.e-button{background-color:${d.accent}!important}`,
    `.e-button-text{color:${d.onAccent}!important}`,
  ].join('');

/** Two `<style>`: a program that throws one away for a rule it does not know keeps the other. */
const HEAD_STYLES = `<style>:root{color-scheme:light dark}@media (prefers-color-scheme:dark){${darkCss(DARK)}}</style>
<style>@media screen and (max-width:480px){.e-pad{padding:${S.space2xl}px ${S.spaceXl}px!important}.e-out{padding:${S.spaceXl}px ${S.spaceM}px!important}}</style>`;

/** What the parts of one mail share: its fonts and the hosts its links may go to. */
type Pen = { font: string; url: (value: string) => string };

/** The style of a text. The font is on each text, as not every program hands it down into a table. */
const type = (pen: Pen, size: number, color: string, top = 0): string =>
  `margin:${top}px 0 0;font-family:${pen.font};font-size:${size}px;line-height:1.6;color:${color}`;

const link = (pen: Pen, label: string, url: string): string =>
  `<a href="${e(url)}" class="e-link" style="font-family:${pen.font};color:${C.accent};text-decoration:underline;word-break:break-all">${e(label)}</a>`;

const row = (cell: string, top: number = S.spaceXl): string =>
  `<tr><td style="padding:${top}px 0 0">${cell}</td></tr>`;

const small = (pen: Pen, inner: string, top = 0): string =>
  `<p class="e-muted" style="${type(pen, S.textS, C.muted, top)}">${inner}</p>`;

function button(pen: Pen, label: string, url: string): string {
  const pad = `${S.spaceL}px ${S.space2xl}px`;
  // The cell is the button: it has the color and the size also where a link gets no padding
  return `<table ${TABLE}><tr><td ${paint.button} style="border-radius:${S.radius}px;mso-padding-alt:${pad}">
<a href="${e(url)}" class="e-button-text" style="display:inline-block;padding:${pad};font-family:${pen.font};font-size:${S.textL}px;line-height:1.25;font-weight:600;color:${C.onAccent};text-decoration:none;border-radius:${S.radius}px">${e(label)}</a>
</td></tr></table>
${small(pen, link(pen, url, url), S.spaceL)}`;
}

const boxed = (cls: string, inner: string, pad: number = S.spaceXl): string =>
  `<table ${TABLE} width="100%" style="border-collapse:separate"><tr><td ${cls} style="padding:${pad}px;border-radius:${S.radius}px">${inner}</td></tr></table>`;

function code(pen: Pen, label: string, value: string): string {
  return boxed(
    paint.box,
    `<p class="e-muted" style="${type(pen, S.textM, C.muted)};text-align:center">${e(label)}</p>
<p class="e-text" style="margin:${S.spaceM / 2}px 0 0;font-family:${MONO};font-size:${S.space3xl}px;line-height:1.25;font-weight:600;letter-spacing:4px;color:${C.text};text-align:center">${e(value)}</p>`,
  );
}

function facts(pen: Pen, rows: readonly (readonly [string, string])[]): string {
  const lines = rows.map(([label, value], index) => {
    const top = index === 0 ? 0 : S.spaceM;
    return `<tr><td class="e-muted" width="38%" style="padding:${top}px ${S.spaceL}px 0 0;vertical-align:top;${type(pen, S.textM, C.muted)}">${e(label)}</td>
<td class="e-text" style="padding:${top}px 0 0;vertical-align:top;word-break:break-word;${type(pen, S.textM, C.text)}">${e(value)}</td></tr>`;
  });
  return boxed(paint.box, `<table ${TABLE} width="100%">${lines.join('')}</table>`);
}

function note(pen: Pen, text: string, warning: boolean): string {
  return warning
    ? boxed(
        paint.warn,
        `<p class="e-warn-text" style="${type(pen, S.textM, C.warning)}">${e(text)}</p>`,
        S.spaceL,
      )
    : boxed(
        paint.box,
        `<p class="e-text" style="${type(pen, S.textM, C.text)}">${e(text)}</p>`,
        S.spaceL,
      );
}

function blockHtml(pen: Pen, block: Block): string {
  if (block.kind === 'text')
    return row(`<p class="e-text" style="${type(pen, S.textL, C.text)}">${e(block.text)}</p>`);
  if (block.kind === 'button') return row(button(pen, block.label, pen.url(block.url)), S.space2xl);
  if (block.kind === 'code') return row(code(pen, block.label, block.code), S.space2xl);
  if (block.kind === 'facts') return row(facts(pen, block.rows), S.space2xl);
  if (block.kind === 'note')
    return row(note(pen, block.text, block.tone === 'warning'), S.space2xl);
  return row(
    `<p style="${type(pen, S.textM, C.text)}">${link(pen, block.label, pen.url(block.url))}</p>`,
  );
}

/**
 * The first words of the mail, for the list of mails only. The marks after them fill the rest of
 * that line, so that the list does not go on with the name of the sender.
 */
const preview = (text: string): string =>
  `<div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all">${e(text)}${'&#847;&zwnj;&nbsp;'.repeat(60)}</div>`;

export function emailHtml(content: EmailContent, brand: Brand): string {
  const pen: Pen = { font: fontOf(content.lang), url: (value) => safeUrl(value, brand.hosts) };
  const help = pen.url(brand.helpUrl);
  const foot = [
    small(pen, e(content.why)),
    small(pen, `${e(content.help)} ${link(pen, help, help)}`, S.spaceM),
    small(pen, e([brand.name, brand.address].filter(Boolean).join(', ')), S.spaceM),
  ];
  return `<!doctype html>
<html lang="${e(content.lang)}" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<meta name="format-detection" content="telephone=no,date=no,address=no,email=no">
<meta name="x-apple-disable-message-reformatting">
<title>${e(content.subject)}</title>
${HEAD_STYLES}
</head>
<body ${paint.bg} style="margin:0;padding:0;background-color:${C.bg};-webkit-text-size-adjust:100%">
${preview(content.preview)}
<table ${TABLE} width="100%" ${paint.bg} style="background-color:${C.bg}"><tr><td class="e-out" align="center" style="padding:${S.space3xl}px ${S.spaceXl}px">
<!--[if mso]><table ${TABLE} width="${S.width}" align="center"><tr><td><![endif]-->
<table ${TABLE} width="100%" style="max-width:${S.width}px;text-align:left"><tr><td style="padding:0 ${S.spaceM / 2}px ${S.spaceXl}px">
<a href="${e(pen.url(brand.url))}" class="e-text" style="font-family:${pen.font};font-size:${S.textL}px;line-height:1.25;font-weight:600;color:${C.text};text-decoration:none">${e(brand.name)}</a>
</td></tr><tr><td ${paint.card} style="padding:${S.space3xl}px;border:1px solid ${C.border};border-radius:${S.radiusCard}px">
<table ${TABLE} width="100%">
<tr><td><h1 class="e-text" style="${type(pen, S.textXl, C.text)};line-height:1.35;font-weight:600">${e(content.heading)}</h1></td></tr>
${content.blocks.map((block) => blockHtml(pen, block)).join('\n')}
</table>
</td></tr><tr><td style="padding:${S.spaceXl}px ${S.spaceM / 2}px 0">
${foot.join('\n')}
</td></tr></table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body>
</html>
`;
}
