import { useEffect, useLayoutEffect, useMemo, useRef, useState } from '#jsx';

import { htmlWith, themeText } from './frameInject';
import {
  runCode,
  type CodeLine,
  type CodeResult,
  type CodeRun,
  type CodeStatus,
  type RunCodeOptions,
} from './runCode';

/** What is shown of a run. */
export type Shown = {
  phase: 'idle' | 'running' | CodeStatus;
  lines: readonly CodeLine[];
  isFull: boolean;
  result: CodeResult | undefined;
};

const NOTHING: Shown = { phase: 'idle', lines: [], isFull: false, result: undefined };
/** Lines are drawn together: a loop that writes a thousand of them is not to draw a thousand times. */
const DRAW_EVERY = 50;
/** With `auto`, how long the code has to stand still before it runs again. */
const TYPING = 500;

export type CodeRunWish = Omit<RunCodeOptions, 'into' | 'onClear' | 'onFull' | 'onLine'> & {
  code: string;
  auto: boolean;
  theme: boolean;
  onEnd: ((result: CodeResult) => void) | undefined;
};

export type CodeRunState = {
  shown: Shown;
  start: () => void;
  stop: () => void;
  /** The iframe of the last run, while it is there. */
  readonly frameRef: { readonly current: HTMLIFrameElement | null };
};

/** Runs the code in `boxRef` when it is asked to, and keeps what came of the last run. */
export function useCodeRun(
  boxRef: { readonly current: HTMLElement | null },
  wish: CodeRunWish,
): CodeRunState {
  const [shown, setShown] = useState(NOTHING);
  const wishRef = useRef(wish);
  useLayoutEffect(() => {
    wishRef.current = wish;
  });
  const runRef = useRef<CodeRun | null>(null);
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  /** Counts the runs: only what the last one tells is shown. */
  const roundRef = useRef(0);

  const start = useMemo(
    () => (): void => {
      const { code, auto: _auto, theme, onEnd: _onEnd, html, ...options } = wishRef.current;
      const box = boxRef.current;
      if (box === null) return;
      roundRef.current += 1;
      const round = roundRef.current;
      runRef.current?.stop();
      let now: Shown = { ...NOTHING, phase: 'running' };
      let timer: ReturnType<typeof setTimeout> | undefined;
      const draw = (): void => {
        clearTimeout(timer);
        timer = undefined;
        if (roundRef.current === round) setShown(now);
      };
      const change = (next: Partial<Shown>): void => {
        now = { ...now, ...next };
        timer ??= setTimeout(draw, DRAW_EVERY);
      };
      const finish = (next: Partial<Shown>): void => {
        now = { ...now, ...next };
        draw();
      };
      const follow = async (run: CodeRun): Promise<void> => {
        const result = await run.result;
        if (roundRef.current !== round) return;
        finish({ phase: result.status, result });
        wishRef.current.onEnd?.(result);
        const why = await run.ended;
        // The page was fine, and later answered no more
        if (roundRef.current === round && why === 'timeout') finish({ phase: why });
      };
      draw();
      try {
        const run = runCode(code, {
          ...options,
          html: html !== undefined && theme ? htmlWith(html, { theme: themeText(box) }) : html,
          into: box,
          onLine: (line) => change({ lines: [...now.lines, line] }),
          onClear: () => change({ lines: [] }),
          onFull: () => change({ isFull: true }),
        });
        runRef.current = run;
        frameRef.current = run.frame;
        void follow(run);
      } catch (error) {
        // A value that cannot be copied, or an address that is none: the app's mistake, said where it is seen
        const { name, message } = error instanceof Error ? error : new Error(String(error));
        const result: CodeResult = { status: 'failed', error: { name, message }, ms: 0 };
        finish({ phase: 'failed', result });
        wishRef.current.onEnd?.(result);
      }
    },
    [boxRef],
  );
  const stop = useMemo(() => (): void => runRef.current?.stop(), []);

  const { auto, code, html, theme } = wish;
  const isFirstRef = useRef(true);
  useEffect(() => {
    if (!auto) return undefined;
    const timer = setTimeout(start, isFirstRef.current ? 0 : TYPING);
    isFirstRef.current = false;
    return () => clearTimeout(timer);
  }, [auto, code, html, theme, start]);
  useEffect(
    () => () => {
      roundRef.current += 1;
      runRef.current?.stop();
    },
    [],
  );
  return { shown, start, stop, frameRef };
}
