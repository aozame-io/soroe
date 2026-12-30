/** A stand-in for the page of a frame that scrolls (the comparison scrolls two of them together). */
const WINDOW = 400;

/** A page that scrolls as a browser's does: no further than its end, and it tells of each move afterwards. */
export function scrollPage(end: number) {
  const events = new EventTarget();
  const pending: (() => void)[] = [];
  const resized: (() => void)[] = [];
  const state = { y: 0, end };
  const moveTo = (y: number): void => {
    const next = Math.min(Math.max(0, y), state.end);
    if (next === state.y) return;
    state.y = next;
    pending.push(() => {
      events.dispatchEvent(new Event('scroll'));
    });
  };
  const win = {
    get scrollX() {
      return 0;
    },
    get scrollY() {
      return state.y;
    },
    scrollTo: ({ top }: { top: number }) => {
      moveTo(top);
    },
    addEventListener: events.addEventListener.bind(events),
    ResizeObserver: class {
      readonly #tell: () => void;
      constructor(tell: () => void) {
        this.#tell = tell;
      }
      observe(): void {
        if (!resized.includes(this.#tell)) resized.push(this.#tell);
      }
      disconnect(): void {
        resized.splice(resized.indexOf(this.#tell), 1);
      }
    },
    document: {
      body: {},
      querySelector: () => null,
      defaultView: undefined as unknown,
      documentElement: {
        scrollWidth: WINDOW,
        clientWidth: WINDOW,
        clientHeight: WINDOW,
        get scrollHeight() {
          return state.end + WINDOW;
        },
      },
    },
  };
  win.document.defaultView = win;
  return {
    win: win as unknown as Window,
    state,
    moveTo,
    /** The length changed; a page that got shorter is moved back by the browser. */
    resize(next: number): void {
      state.end = next;
      moveTo(state.y);
      pending.push(...resized);
    },
    /** Runs what the page has to tell, and says whether there was anything. */
    drain(): boolean {
      const now = pending.splice(0);
      now.forEach((run) => {
        run();
      });
      return now.length > 0;
    },
  };
}
