/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CircleXIcon, WarningIcon } from '#icons';
import { useLayoutEffect, useRef } from '#jsx';

import { cx } from '../../src/dom';
import { Button } from '../button';
import { Icon } from '../icon';
import type { LookProps } from '../look';
import { isAtEnd } from './chatFollow';
import { useWords } from './context';
import { MAX_LINES, type CodeLine, type CodeResult } from './runCode';
import type { CodeAllow } from './sandboxPolicy';
import { useCodeRun, type Shown } from './useCodeRun';
import { useFrameFocus } from './useFrameFocus';
import type { Words } from './words';

import s from './codeRunner.module.css';

export type CodeRunnerProps = Pick<LookProps, 'className'> & {
  /** What the code is, for screen readers: `The example with a loop`. */
  title: string;
  /**
   * The JavaScript to run. `await` works at the top, `return` gives a value back, and so does a single
   * expression such as `1 + 1`. TypeScript is not JavaScript: it does not run.
   */
  code: string;
  /** Variables for the code, by name. They are copied (`structuredClone`): no functions, no elements. */
  values?: Readonly<Record<string, unknown>>;
  /**
   * The HTML of the page the code runs in, `''` for an empty one. The page is shown. Without it the
   * code runs in a worker: there is no `document`, and an endless loop can always be ended. Scripts
   * and `onclick` in the HTML do not run, only `code` does.
   */
  html?: string;
  /** The height of that page, in pixels or as any CSS length. */
  height?: number | string;
  /**
   * Gives that page the theme of where it is: light or dark, and the colors and sizes as `--soroe-*`
   * properties, for its CSS to use.
   */
  theme?: boolean;
  /**
   * What the code may do: `network` (`true`, or a list of origins), `dialogs`, `popups`, `downloads`.
   * It may do none of these unless you say so. The app's page, its cookies and its storage are out of
   * its reach whatever you say.
   */
  allow?: CodeAllow;
  /** After this many milliseconds the code is ended. `0` never ends it. */
  timeout?: number;
  /** The console takes this many lines in one run. The rest is dropped. */
  maxLines?: number;
  /** Runs the code as soon as it is there, and again after it has changed. Else it waits for the button. */
  auto?: boolean;
  /** The code has come to its end, or has been ended: what it gave, or the error. */
  onEnd?: (result: CodeResult) => void;
};

const STATUS = {
  running: 'codeRunning',
  failed: 'codeFailed',
  timeout: 'codeTimeout',
  stopped: 'codeStopped',
  blocked: 'codeBlocked',
} as const;

const statusText = ({ phase, result }: Shown, words: Words): string => {
  if (phase === 'idle') return '';
  if (phase === 'done') return words.codeDone(Math.round(result?.ms ?? 0));
  return words[STATUS[phase]];
};

function Line({ level, text, line }: CodeLine) {
  const words = useWords();
  return (
    <div className={cx(s['line'], s[`is-${level}`])}>
      {level === 'error' || level === 'warn' ? (
        <Icon name={level === 'error' ? CircleXIcon : WarningIcon} size="s" />
      ) : null}
      <span className={s['text']}>{text}</span>
      {line === undefined ? null : <span className={s['where']}>{words.codeLine(line)}</span>}
    </div>
  );
}

/**
 * Runs JavaScript that is text, such as what a user wrote or what an AI answered, away from the app, and
 * shows what comes of it: its page, its console, what it gave, and its errors.
 */
export function CodeRunner({
  title,
  code,
  values,
  html,
  height = 200,
  theme = false,
  allow,
  timeout,
  maxLines = MAX_LINES,
  auto = false,
  onEnd,
  className,
}: CodeRunnerProps) {
  const words = useWords();
  const boxRef = useRef<HTMLDivElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const isFollowingRef = useRef(true);
  const { shown, start, stop, frameRef } = useCodeRun(boxRef, {
    title,
    code,
    html,
    theme,
    maxLines,
    auto,
    onEnd,
    values,
    allow,
    timeout,
  });
  const isFocused = useFrameFocus(frameRef);
  const { phase, lines, isFull, result } = shown;
  const isRunning = phase === 'running';
  const error = result?.error;
  const hasOutput = lines.length > 0 || result?.text !== undefined || error !== undefined;

  // The newest line stays in view, until the reader scrolls back
  useLayoutEffect(() => {
    const log = logRef.current;
    if (log !== null && isFollowingRef.current) log.scrollTop = log.scrollHeight;
  }, [shown]);

  return (
    <div className={cx(s['runner'], className)} role="group" aria-label={title}>
      <div className={s['bar']}>
        <Button
          size="s"
          onClick={() => {
            isFollowingRef.current = true;
            if (isRunning) stop();
            else start();
          }}
        >
          {isRunning ? words.stop : words.runCode}
        </Button>
        <span role="status" className={s['status']}>
          {statusText(shown, words)}
        </span>
      </div>
      {/* The iframe is put in here by hand: each run has its own */}
      <div
        ref={boxRef}
        className={cx(s['page'], isFocused && s['is-focused'])}
        style={{ height: typeof height === 'number' ? `${String(height)}px` : height }}
        hidden={html === undefined}
      />
      {hasOutput ? (
        <div
          ref={logRef}
          className={s['log']}
          role="log"
          aria-label={words.codeOutput}
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- it scrolls, and the keys have to reach it
          tabIndex={0}
          onScroll={() => {
            if (logRef.current !== null) isFollowingRef.current = isAtEnd(logRef.current);
          }}
        >
          {lines.map((line, i) => (
            // oxlint-disable-next-line react/no-array-index-key -- lines only come at the end
            <Line key={i} {...line} />
          ))}
          {isFull ? <div className={s['note']}>{words.codeFull(maxLines)}</div> : null}
          {error === undefined ? null : (
            <Line
              level="error"
              text={[error.name, error.message].filter((part) => part !== '').join(': ')}
              {...(error.line === undefined ? {} : { line: error.line })}
            />
          )}
          {result?.text === undefined ? null : (
            <div className={cx(s['line'], s['is-result'])}>
              <span className={s['sign']}>{words.codeResult}</span>
              <span className={s['text']}>{result.text}</span>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
