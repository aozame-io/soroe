/* oxlint-disable no-script-url -- an address that must not get through */
/** The sample mails (stories/emails): every mail in every language, as a mail program needs it. */
import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import { resolveToken, tokensOf } from '../docs/readTokens';
import { email } from '../stories/emails/email';
import { MAILS, type MailId } from '../stories/emails/mails';
import { escapeHtml, fill, maskEmail, plain, safeUrl } from '../stories/emails/safe';
import { BRAND, sampleData, type Language } from '../stories/emails/sample';
import { DARK, LIGHT, SIZES, type EmailColors } from '../stories/emails/theme';
import { en, type EmailWords } from '../stories/emails/wordsEn';
import { ja } from '../stories/emails/wordsJa';
import { zh } from '../stories/emails/wordsZh';

const WORDS: Record<Language, EmailWords> = { en, ja, zh };
const LANGUAGES = ['en', 'ja', 'zh'] as const;
const IDS = Object.keys(MAILS) as MailId[];
const all = LANGUAGES.flatMap((language) =>
  IDS.map((id) => {
    const mail = email(id, WORDS[language], BRAND, sampleData(language)[id]);
    return [`${language} ${id}`, mail] as const;
  }),
);

const tokens = join(import.meta.dir, '../../ui/src/tokens');
const css =
  (await Bun.file(join(tokens, 'base.css')).text()) +
  (await Bun.file(join(tokens, 'purpose.css')).text());
const six = (hex: string): string =>
  hex.length === 4 ? hex.replaceAll(/[\da-f]/giu, '$&$&') : hex;

/** Relative luminance and contrast, as WCAG 2 defines them. */
function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [low = 0, high = 0] = [luminance(a), luminance(b)].toSorted((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

describe.each([
  ['light', LIGHT],
  ['dark', DARK],
] as const)('the %s colors', (theme, colors: EmailColors) => {
  const NAMES: Record<keyof EmailColors, string> = {
    bg: '--soroe-bg',
    surface: '--soroe-surface',
    box: '--soroe-surface-hover',
    border: '--soroe-border',
    text: '--soroe-text',
    muted: '--soroe-text-muted',
    accent: '--soroe-accent',
    onAccent: '--soroe-on-accent',
    warning: '--soroe-warning',
    warningSoft: '--soroe-warning-soft',
  };

  test('are the tokens of Soroe UI, as plain values', () => {
    const now = tokensOf(css, theme);
    const fromTokens = Object.fromEntries(
      Object.entries(NAMES).map(([key, name]) => [key, six(resolveToken(now, name))]),
    );
    expect(colors).toEqual(fromTokens as EmailColors);
  });

  test('can be read: 4.5 to 1 for every text on what is behind it', () => {
    const pairs = [
      [colors.text, colors.surface],
      [colors.text, colors.box],
      [colors.text, colors.bg],
      [colors.muted, colors.surface],
      [colors.muted, colors.box],
      [colors.muted, colors.bg],
      [colors.accent, colors.surface],
      [colors.accent, colors.bg],
      [colors.onAccent, colors.accent],
      [colors.warning, colors.warningSoft],
    ] as const;
    pairs.forEach(([front, back]) => {
      expect(contrast(front, back), `${front} on ${back}`).toBeGreaterThanOrEqual(4.5);
    });
  });
});

test('the sizes are the tokens of Soroe UI', () => {
  const now = tokensOf(css, 'light');
  const px = (name: string): number => Number.parseInt(resolveToken(now, name), 10);
  expect(SIZES).toMatchObject({
    textS: px('--soroe-text-s'),
    textM: px('--soroe-text-m'),
    textL: px('--soroe-text-l'),
    textXl: px('--soroe-text-xl'),
    spaceM: px('--soroe-space-m'),
    spaceL: px('--soroe-space-l'),
    spaceXl: px('--soroe-space-xl'),
    space2xl: px('--soroe-space-2xl'),
    space3xl: px('--soroe-space-3xl'),
    radius: px('--soroe-radius-m'),
  });
});

describe('the words', () => {
  const names = (text: unknown): string[] =>
    typeof text === 'string' ? (text.match(/\{\w+\}/gu) ?? []).toSorted() : [];

  test.each(['ja', 'zh'] as const)('%s has the same texts with the same names as English', (l) => {
    const other = WORDS[l] as unknown as Record<string, unknown>;
    Object.entries(en).forEach(([key, value]) => {
      if (typeof value === 'object') {
        const texts = other[key] as Record<string, string>;
        expect(Object.keys(texts), key).toEqual(Object.keys(value));
        Object.entries(value).forEach(([name, text]) => {
          expect(names(texts[name]), `${key}.${name}`).toEqual(names(text));
        });
      } else expect(names(other[key]), key).toEqual(names(value));
    });
  });
});

describe.each(all)('%s', (_, mail) => {
  test('has a subject and a line for the list of mails, each one short line', () => {
    [mail.subject, mail.preview].forEach((line) => {
      expect(line).not.toMatch(/[{}\n\r]/u);
      expect(line.length).toBeGreaterThan(4);
    });
    // More is cut off in the list of most mail programs
    expect(mail.subject.length).toBeLessThanOrEqual(70);
    expect(mail.preview.length).toBeLessThanOrEqual(110);
  });

  test('is HTML that a mail program keeps as it is', () => {
    const { html } = mail;
    // Nothing that is loaded, run or sent, and no CSS that only a browser knows
    expect(html).not.toMatch(/<(?:img|script|link|form|input|iframe|svg|video|object)\b/iu);
    expect(html).not.toMatch(/url\(|var\(|@import|@font-face|position:|display:(?:flex|grid)/iu);
    expect(html).not.toMatch(/\{\w+\}/u);
    // Gmail shows the first 102 KB of a mail, and reads 16 KB of `<style>`
    expect(new TextEncoder().encode(html).length).toBeLessThan(20_000);
    const styles = Array.from(html.matchAll(/<style>(?<css>[\s\S]*?)<\/style>/gu), (m) => m[1]);
    expect(styles.join('').length).toBeLessThan(2000);
    expect(html).toContain('<meta name="color-scheme" content="light dark">');
    // Every color and size is on its element: the mail is whole without `<style>`
    const bare = html.replaceAll(/<style>[\s\S]*?<\/style>/gu, '');
    bare.match(/<(?:p|h1|a)\b[^>]*>/gu)?.forEach((tag) => {
      expect(tag).toContain('font-family:');
      expect(tag).toMatch(/color:#[\da-f]{6}|<p style/u);
    });
  });

  test('says the same as text', () => {
    const { html, text } = mail;
    expect(text).not.toMatch(/<[a-z/]|&\w+;|\{\w+\}/u);
    const shown = html
      .replaceAll(
        /<style>[\s\S]*?<\/style>|<title>[\s\S]*?<\/title>|<div style="display:none[\s\S]*?<\/div>/gu,
        '',
      )
      .replaceAll(/<[^>]+>/gu, '\n')
      .replaceAll('&amp;', '&')
      .replaceAll('&#39;', "'")
      .replaceAll('&quot;', '"');
    const lines = (value: string): string[] =>
      value
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line !== '' && line !== '--');
    // In the text, a label and its value share a line, and a link has its label before it
    const inHtml = new Set(lines(shown));
    const links = new Set(Array.from(html.matchAll(/href="(?<to>[^"]+)"/gu), (m) => m[1]));
    lines(text).forEach((line) => {
      if (line.startsWith('https://')) {
        expect(links, line).toContain(line.replaceAll('&', '&amp;'));
        return;
      }
      const parts = line.includes(': ') ? line.split(': ') : [line.replace(/:$/u, '')];
      const found = inHtml.has(line) || parts.every((part) => inHtml.has(part.trim()));
      expect(found, line).toBe(true);
    });
  });
});

describe('values from outside', () => {
  test('a text in HTML is only text', () => {
    expect(escapeHtml(`<a href="x" title='y'>&amp;</a>`)).toBe(
      '&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;amp;&lt;/a&gt;',
    );
  });

  test('a value is one line, without marks that are not seen, and not too long', () => {
    expect(plain('  Aoi\r\nBcc:\tx@example.com  ')).toBe('Aoi Bcc: x@example.com');
    expect(plain('\u202Egpj.exe\u0000')).toBe('gpj.exe');
    expect(plain('a'.repeat(300))).toBe(`${'a'.repeat(199)}…`);
    expect(plain('👩‍👩‍👧'.repeat(5), 4)).toBe(`${'👩‍👩‍👧'.repeat(3)}…`);
  });

  test('names are filled in once, and a missing one stops the mail', () => {
    expect(fill('Hello {name}, from {team}', { name: '{team}', team: 'Design' })).toBe(
      'Hello {team}, from Design',
    );
    expect(() => fill('Hello {name}')).toThrow('No value for {name}');
  });

  test('a link is https on a host of the brand', () => {
    const hosts = ['app.example.com'];
    expect(safeUrl('https://app.example.com/reset?token=a b', hosts)).toBe(
      'https://app.example.com/reset?token=a%20b',
    );
    expect(safeUrl('https://other.example/')).toBe('https://other.example/');
    [
      'http://app.example.com/',
      'javascript:alert(1)',
      'https://app.example.com@evil.example/',
      'https://user:pass@app.example.com/',
      'https://app.example.com.evil.example/',
      '/reset',
      '',
    ].forEach((bad) => {
      expect(() => safeUrl(bad, hosts), bad).toThrow(TypeError);
    });
  });

  test('an address is shown in part', () => {
    expect(maskEmail('aoi@example.org')).toBe('a••@example.org');
    expect(maskEmail('@example.org')).toBe('•••');
    expect(maskEmail('aoi')).toBe('•••');
  });
});
