/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { ART_HEIGHT, ART_PAINT, ART_WIDTH, ERROR_ART, type ErrorKind } from '../../src/errorArt';
import { useWords } from './context';
import { Heading } from './heading';

import s from './errorPage.module.css';

export type { ErrorKind } from '../../src/errorArt';

/** The drawing of a kind of error. Only for the eye: the words beside it say what happened. */
export function ErrorArt({ kind }: { kind: ErrorKind }) {
  return (
    <svg
      className={s['art']}
      viewBox={`0 0 ${String(ART_WIDTH)} ${String(ART_HEIGHT)}`}
      aria-hidden="true"
    >
      {ERROR_ART[kind].map(({ tag: Shape, paint, at }) => (
        <Shape key={Object.values(at).join(' ')} {...at} style={ART_PAINT[paint]} />
      ))}
    </svg>
  );
}

export type ErrorPageProps = {
  /**
   * What went wrong. It picks the drawing, and the words when you give none: `notFound` (404),
   * `forbidden` (403), `signedOut` (401), `serverError` (500), `maintenance` (503), `offline`,
   * `busy` (429) or `loadFailed`.
   */
  kind?: ErrorKind;
  /** A code above the title, for those who report it: `404`. */
  code?: ReactNode;
  /** What happened, in a few words. Left out, the words of the `kind`. */
  title?: ReactNode;
  /** What to do next. Left out, the words of the `kind`. */
  children?: ReactNode;
  /** The way out: a `Button` that tries again, a link back. Always give at least one. */
  actions?: ReactNode;
  /** The technical message, for whoever looks into it. It stays folded until asked for. */
  details?: ReactNode;
  /** The line that opens `details`: `Details`. */
  detailsLabel?: string;
  /** In place of the drawing of the `kind`. `null` shows none. */
  art?: ReactNode;
  /** Where the title is in the outline. `1` for a page of its own, `2` or `3` inside a page. */
  level?: 1 | 2 | 3;
  /** Smaller, for a part of a page that failed: a card, a panel. */
  compact?: boolean;
  /** As high as the window, with the message in the middle: for a page that shows nothing else. */
  fill?: boolean;
  /** For the result of what the user did: a screen reader reads it when it appears. */
  alert?: boolean;
};

/**
 * A whole page, or a part of one, that cannot be shown: what happened, what to do next, and a way
 * out. It works without client JavaScript, so a server can send it as it is.
 */
export function ErrorPage({
  kind = 'serverError',
  code,
  title,
  children,
  actions,
  details,
  detailsLabel,
  art,
  level = 1,
  compact = false,
  fill = false,
  alert = false,
}: ErrorPageProps) {
  const words = useWords();
  const own = words.errors[kind];
  return (
    <div
      className={cx(s['error-page'], compact && s['is-compact'], fill && s['is-fill'])}
      role={alert ? 'alert' : undefined}
    >
      {art === undefined ? <ErrorArt kind={kind} /> : art}
      {code !== undefined && <p className={s['code']}>{code}</p>}
      <Heading level={level} className={s['title']}>
        {title ?? own.title}
      </Heading>
      <p className={s['text']}>{children ?? own.text}</p>
      {actions !== undefined && <div className={s['actions']}>{actions}</div>}
      {details !== undefined && (
        <details className={s['details']}>
          <summary>{detailsLabel ?? words.details}</summary>
          <pre>{details}</pre>
        </details>
      )}
    </div>
  );
}
