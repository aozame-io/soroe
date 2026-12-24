/** @jsxImportSource #jsx */
import { Card, CodeBlock, SegmentedControl, Stack } from '@soroe/ui/preact';

import { useEffect, useRef, useState } from '#jsx';

import { email } from './email';
import type { MailId } from './mails';
import { BRAND, isLanguage, sampleData } from './sample';
import { en } from './wordsEn';
import { ja } from './wordsJa';
import { zh } from './wordsZh';

import s from './emailPreview.module.css';

const WORDS = { en, ja, zh };
const DARK_ONLY = '@media (prefers-color-scheme:dark)';

export type EmailPreviewProps = {
  /** Which mail of ./mails.ts. */
  mail: MailId;
  /** `en`, `ja` or `zh`: the language the mail is written in. */
  language?: string;
  /** Starts with the colors of a mail program in its dark mode. */
  dark?: boolean;
};

/** As high as the page inside it, which runs no script that could say so itself. */
function fit(frame: HTMLIFrameElement | null): void {
  const page = frame?.contentDocument?.documentElement;
  if (frame && page) frame.style.height = `${String(page.scrollHeight)}px`;
}

/**
 * A mail as its receiver meets it: the line in the list of mails, then the mail in the window of a
 * mail program, in light or dark colors, wide or as narrow as a phone, or as plain text. The mail is drawn
 * in a frame that runs no script, and its links lead nowhere.
 */
export function EmailPreview({ mail, language = 'en', dark = false }: EmailPreviewProps) {
  const [version, setVersion] = useState<'html' | 'text'>('html');
  const [colors, setColors] = useState<'light' | 'dark'>(dark ? 'dark' : 'light');
  const [width, setWidth] = useState<'wide' | 'narrow'>('wide');
  const frameRef = useRef<HTMLIFrameElement>(null);
  const key = isLanguage(language) ? language : 'en';
  const { subject, preview, html, text } = email(mail, WORDS[key], BRAND, sampleData(key)[mail]);

  // A frame does not take the colors its reader prefers from this page, so the rules for dark are made to hold always
  const shown = colors === 'dark' ? html.replace(DARK_ONLY, '@media all') : html;

  useEffect(() => {
    const frame = frameRef.current;
    if (frame && frame.srcdoc !== shown) frame.srcdoc = shown;
    // The lines are as long as the width allows: after it changes, the page has another height
    const id = requestAnimationFrame(() => fit(frame));
    return () => cancelAnimationFrame(id);
  }, [shown, version, width]);

  return (
    <Stack gap="l">
      <Card>
        <Stack gap="s">
          <span className={s['muted']}>{`${BRAND.name} <no-reply@example.com>`}</span>
          <span className={s['subject']}>{subject}</span>
          <span className={s['muted']}>{preview}</span>
        </Stack>
      </Card>
      <Stack row gap="l">
        <SegmentedControl
          label="Version"
          items={[
            { id: 'html', title: 'HTML' },
            { id: 'text', title: 'Text only' },
          ]}
          selected={version}
          onSelect={setVersion}
        />
        <SegmentedControl
          label="Colors"
          items={[
            { id: 'light', title: 'Light' },
            { id: 'dark', title: 'Dark' },
          ]}
          selected={colors}
          onSelect={setColors}
        />
        <SegmentedControl
          label="Width"
          items={[
            { id: 'wide', title: 'Wide' },
            { id: 'narrow', title: 'Narrow' },
          ]}
          selected={width}
          onSelect={setWidth}
        />
      </Stack>
      {version === 'html' ? (
        <iframe
          ref={frameRef}
          title="The email"
          // No scripts, forms or pop-ups. The same origin lets this page read the height
          sandbox="allow-same-origin"
          // The links lead nowhere here, so the Tab key goes past the mail. It is still read
          tabIndex={-1}
          className={[s['frame'], width === 'narrow' ? s['narrow'] : ''].join(' ')}
          onLoad={() => {
            fit(frameRef.current);
            frameRef.current?.contentDocument?.addEventListener('click', (event) => {
              event.preventDefault();
            });
          }}
        />
      ) : (
        <CodeBlock label="Email as text">{text}</CodeBlock>
      )}
    </Stack>
  );
}
