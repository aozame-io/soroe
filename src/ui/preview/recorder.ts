/** Collects what happened while a story was shown, for `soroe test` (which drives the preview headlessly). */
import type { A11yViolation, PlayStatus, PlayStep, ToManager } from '../../shared/channel/channel';
import type { ConsoleOutput } from './consoleCapture';

export type StoryResult = {
  id: string;
  status: 'passed' | 'failed';
  ms: number;
  error?: string | undefined;
  /**
   * Where the error was thrown. The runner turns it into the lines of the project's own files
   * (`at src/Button.tsx:12`), or removes it when there are none.
   */
  stack?: string | undefined;
  /** Warnings and errors written to the console. */
  console?: ConsoleOutput[] | undefined;
  play?: PlayStatus | undefined;
  steps: PlayStep[];
  a11y: A11yViolation[];
  /** `parameters.a11y.test`: 'error' makes violations fail the story, 'todo' only reports them. */
  a11yMode: 'error' | 'todo' | 'off';
};

type Entry = Omit<StoryResult, 'status'>;

export const EMPTY_STORY =
  'the story rendered nothing (no element or text on the page). Tag it `!test` if that is intended.';

const HIDDEN_TAGS = new Set(['SCRIPT', 'STYLE', 'LINK', 'TEMPLATE', 'NOSCRIPT']);
const shows = (el: Element): boolean => !HIDDEN_TAGS.has(el.tagName);
/** What soroe itself adds to <body>: highlights, and the scripts of HTML-string stories (simulatePageLoad). */
const OWN_IDS = /^(?:storybook-highlights|scripts-root$)/u;

/**
 * Whether the page shows nothing from the story: the story root has no element and no text, and
 * nothing (a portal, a dialog appended to <body>) was added next to the nodes the page started with.
 */
export function pageIsEmpty(doc: Document, initial: ReadonlySet<Element>): boolean {
  const root = doc.querySelector('#storybook-root');
  if (root === null) return false;
  if ([...root.querySelectorAll('*')].some(shows) || root.textContent.trim() !== '') return false;
  return ![...doc.body.children].some(
    (el) => !initial.has(el) && shows(el) && !OWN_IDS.test(el.id),
  );
}

export function createRecorder() {
  const entries = new Map<string, Entry>();
  const entryFor = (id: string): Entry => {
    const found = entries.get(id);
    if (found !== undefined) return found;
    const created: Entry = { id, ms: 0, steps: [], a11y: [], a11yMode: 'todo' };
    entries.set(id, created);
    return created;
  };

  return {
    reset(id: string): void {
      entries.delete(id);
    },
    record(msg: ToManager): void {
      if (msg.type === 'storyRendered') {
        entryFor(msg.id).ms = msg.ms;
      } else if (msg.type === 'storyError') {
        const e = entryFor(msg.id);
        e.error = msg.message;
        e.stack = msg.stack;
      } else if (msg.type === 'playStatus') {
        const e = entryFor(msg.id);
        e.play = msg.status;
        e.steps = msg.steps;
        if (msg.error !== undefined) {
          e.error = msg.error;
          e.stack = msg.stack;
        }
      } else if (msg.type === 'a11yResults') {
        const e = entryFor(msg.id);
        e.a11y = msg.violations;
        e.a11yMode = msg.mode;
      }
    },
    /**
     * The story finished without an error but put nothing on the page. A renderer that silently
     * mounts nothing (a template it ignores, a wrapper that drops the story) would otherwise pass.
     * Not after a play function that passed: it found what it looked for, and what it did may
     * have emptied the page (a dialog that it closed, a redirect).
     */
    renderedNothing(id: string): void {
      const e = entryFor(id);
      if (e.play !== 'passed') e.error ??= EMPTY_STORY;
    },
    /** Errors nothing caught, unless the story failed already (they are in that failure then). */
    unhandled(id: string, message: string | undefined): void {
      if (message !== undefined) entryFor(id).error ??= message;
    },
    result(id: string): StoryResult {
      const e = entryFor(id);
      const a11yFailed = e.a11yMode === 'error' && e.a11y.length > 0;
      const failed = e.error !== undefined || e.play === 'failed' || a11yFailed;
      return { ...e, status: failed ? 'failed' : 'passed' };
    },
  };
}

/**
 * `soroe test` runs many stories on one page. What a story left behind (an element its play function
 * appended to `<body>`, a storage entry, the scroll position) would change what the next story shows,
 * and so its screenshot and its accessibility check. So the page goes back to how the first story
 * found it, each time another story is about to render. Style sheets and scripts stay: libraries put
 * them into `<body>` once and rely on them.
 */
type Stored = { storage: Storage; entries: [string, string][] };

/** A page that blocks storage (a sandboxed frame) throws on reading the property itself. */
function stored(): Stored[] {
  const found: Stored[] = [];
  (['localStorage', 'sessionStorage'] as const).forEach((name) => {
    try {
      const storage = globalThis[name];
      const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i) ?? '');
      found.push({ storage, entries: keys.map((key) => [key, storage.getItem(key) ?? '']) });
    } catch {
      // nothing to put back
    }
  });
  return found;
}

function restore({ storage, entries }: Stored): void {
  try {
    storage.clear();
    entries.forEach(([key, value]) => {
      storage.setItem(key, value);
    });
  } catch {
    // a full or blocked storage: the story that needs it reports that itself
  }
}

/**
 * Returns what puts the page back. Call it when the story before is unmounted and the next one is not
 * rendered yet (a library removing its own portal from `<body>` afterwards would not find it). The
 * first call only remembers the page: `beforeAll` may have added a portal root or signed in by then.
 */
export function keepPage(): () => void {
  let first: { body: Set<Element>; stores: Stored[] } | undefined;
  return () => {
    const doc = document;
    if (first === undefined) {
      first = { body: new Set(doc.body.children), stores: stored() };
      return;
    }
    const { body } = first;
    // (A copy: the list changes while elements are removed.)
    const left = [...doc.body.children].filter((el) => !body.has(el));
    left.forEach((el) => {
      if (shows(el)) el.remove();
    });
    first.stores.forEach((store) => {
      restore(store);
    });
    doc.defaultView?.scrollTo(0, 0);
  };
}

/** One per page: a page has one preview. */
export const resetPage = keepPage();
