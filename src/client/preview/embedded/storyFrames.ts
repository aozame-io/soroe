/**
 * Stories in iframes of their own on a page of an addon (`storyFrame()` and `walkPlay()` of the preview
 * API). A story with a play function takes the keyboard focus while it plays, so two at once would type
 * into each other: these load one after another.
 */
import { listenToPreview, send, type ToManager, type ToPreview } from '../../channel';

/** A play function that takes longer keeps the others waiting no more. */
const LONGEST_PLAY = 15_000;

type PlayStatus = Extract<ToManager, { type: 'playStatus' }>;

/** What `walkPlay()` sees each time that the play function stops. */
export type PlayStop = {
  /** Labels of the interactions that have run, as in the Interactions panel. */
  done: string[];
  /** The page of the story. */
  document: Document;
};

type Stop = PlayStatus | 'error';

const stopOf = (msg: ToManager): Stop | undefined => {
  if (msg.type === 'storyError') return 'error';
  return msg.type === 'playStatus' && msg.status !== 'running' ? msg : undefined;
};
const endOf = (msg: ToManager): Stop | undefined => {
  const stop = stopOf(msg);
  return stop !== 'error' && stop?.status === 'paused' ? undefined : stop;
};
/** An embedded story says that it waits before it is drawn; one that draws itself runs up to there. */
const isDrawn = (msg: ToManager): true | undefined =>
  msg.type === 'storyRendered' ||
  msg.type === 'storyError' ||
  (msg.type === 'playStatus' && msg.status === 'running') ||
  undefined;

/** The first message of the story in the frame that `pick` takes; `undefined` when none comes. */
function hear<T>(
  frame: HTMLIFrameElement,
  pick: (msg: ToManager) => T | undefined,
): Promise<T | undefined> {
  return new Promise((resolve) => {
    const limit = Date.now() + LONGEST_PLAY;
    const stop = listenToPreview((msg, { source }) => {
      const heard = source === frame.contentWindow ? pick(msg) : undefined;
      if (heard !== undefined) done(heard);
    });
    const timer = setInterval(() => {
      if (!frame.isConnected || Date.now() > limit) done();
    }, 200);
    const done = (heard?: T): void => {
      stop();
      clearInterval(timer);
      resolve(heard);
    };
  });
}

/** Loads the story, which waits before its first interaction (as every embedded one). */
async function hold(frame: HTMLIFrameElement, src: string): Promise<Stop | undefined> {
  const heard = Promise.all([hear(frame, stopOf), hear(frame, isDrawn)]);
  frame.src = `${src}&embed=true`;
  const [at] = await heard;
  keepScrollInside(frame);
  return at;
}

/**
 * Focus scrolls the element into view, in the pages around the iframe too: this one would jump while its
 * reader scrolls.
 */
function keepScrollInside(frame: HTMLIFrameElement): void {
  const prototype = frame.contentDocument?.defaultView?.HTMLElement.prototype;
  if (prototype === undefined) return;
  // oxlint-disable-next-line typescript/unbound-method -- called with the element below
  const { focus } = prototype;
  prototype.focus = function focusInside(this: HTMLElement, options?: FocusOptions) {
    focus.call(this, { ...options, preventScroll: true });
  };
}

function control(
  frame: HTMLIFrameElement,
  msg: Extract<ToPreview, { type: 'playControl' }>,
): Promise<Stop | undefined> {
  const next = hear(frame, msg.action === 'end' ? endOf : stopOf);
  if (frame.contentWindow !== null) send(frame.contentWindow, msg);
  return next;
}

let turn = Promise.resolve();

/** Runs `task` when the frames before it are ready, if the frame is still on the page by then. */
function inTurn(frame: HTMLIFrameElement, task: () => Promise<unknown>): Promise<void> {
  const before = turn;
  const run = async (): Promise<void> => {
    await before;
    if (!frame.isConnected) return; // another page is shown by now
    const focused = document.activeElement;
    try {
      await task();
    } catch (error) {
      console.error('[soroe]', error);
    }
    // Give the focus back to where the reader was
    if (document.activeElement !== frame) return;
    frame.blur();
    if (focused instanceof HTMLElement && focused.isConnected)
      focused.focus({ preventScroll: true });
  };
  turn = run();
  return turn;
}

/**
 * An iframe that loads `src` once it is on the page and near the visible part. `until`: its play function
 * stops for good after this many interactions.
 */
export function lazyFrame(src: string, plays: boolean, until?: number): HTMLIFrameElement {
  const frame = document.createElement('iframe');
  if (!plays) {
    frame.loading = 'lazy';
    frame.src = src;
    return frame;
  }
  const show = async (): Promise<void> => {
    if (typeof (await hold(frame, src)) !== 'object' || until === 0) return;
    await control(
      frame,
      until === undefined
        ? { type: 'playControl', action: 'end' }
        : { type: 'playControl', action: 'goto', index: until },
    );
  };
  const seen = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      seen.disconnect();
      void inTurn(frame, show);
    },
    { rootMargin: '100%' },
  );
  seen.observe(frame);
  return frame;
}

/** Plays the story in the frame, stopping before the first interaction and after each. */
export function walkFrame(
  frame: HTMLIFrameElement,
  src: string,
  visit: (stop: PlayStop) => void,
): Promise<void> {
  return inTurn(frame, async () => {
    let at = await hold(frame, src);
    // oxlint-disable-next-line no-restricted-syntax -- one interaction after the other
    while (typeof at === 'object' && frame.contentDocument !== null) {
      const ran = at.steps.filter((s) => s.status !== 'pending');
      visit({ done: ran.map((s) => s.label), document: frame.contentDocument });
      if (at.status !== 'paused') return;
      // oxlint-disable-next-line no-await-in-loop -- as above
      at = await control(frame, { type: 'playControl', action: 'next' });
    }
  });
}

/** The address of a story on a page of its own, with the globals that differ (`over`, as in the address bar). */
export function frameUrl(storyId: string, over: string): string {
  const id = encodeURIComponent(storyId);
  return `iframe.html?viewMode=story&id=${id}${over === '' ? '' : `&globals=${over}`}`;
}
