/** The pin notes addon in the manager: the panel, what is kept, and the Markdown (happy-dom). */
import { beforeAll, beforeEach, expect, test } from 'bun:test';

import { type Note, toMarkdown } from '../../../src/addons/pinNotes/notes';
import { PICK, PICKED, READY, SHOW, type Target } from '../../../src/addons/pinNotes/shared';
import type {
  ManagerContext,
  visiblePanels,
  visibleTools,
} from '../../../src/client/manager/registry';
import type { API } from '../../../src/manager';
import { setupDom } from '../../dom';

setupDom('<div id="app"></div>');

const KEY = 'soroe:pinNotes:/';
const BUTTON = {
  id: 'button--primary',
  title: 'Forms/Button',
  name: 'Primary',
  importPath: './src/Button.stories.tsx',
};
const CARD = {
  id: 'card--plain',
  title: 'Card',
  name: 'Plain',
  importPath: './src/Card.stories.tsx',
};
const TARGET: Target = {
  selector: '#save',
  name: 'button#save',
  text: 'Save',
  width: 800,
  height: 600,
};

type Listener = (value?: unknown) => void;
const listeners: Record<string, Listener> = {};
let sent: unknown[][] = [];
let story: typeof BUTTON | undefined = BUTTON;
let shortcut: (() => void) | undefined;
const api = {
  getCurrentStoryData: () => story,
  setAddonShortcut: async (_id: string, s: { action: () => void }) => {
    shortcut = s.action;
  },
  on: (event: string, fn: Listener) => {
    listeners[event] = fn;
  },
  emit: (...args: unknown[]) => {
    sent.push(args);
  },
  refresh: () => undefined,
  togglePanel: (open: boolean) => sent.push(['togglePanel', open]),
  setSelectedPanel: (id: string) => sent.push(['setSelectedPanel', id]),
  selectStory: (id: string) => sent.push(['selectStory', id]),
} as unknown as API;

const ctx = {
  storyId: BUTTON.id,
  viewMode: 'story',
  parameters: {},
} as unknown as ManagerContext;
let registry: { visiblePanels: typeof visiblePanels; visibleTools: typeof visibleTools };

beforeAll(async () => {
  registry = await import('../../../src/client/manager/registry');
  const { loadAddons } = await import('../../../src/client/manager/storybookApi');
  await import('../../../src/addons/pinNotes/manager');
  loadAddons(api);
});

beforeEach(() => {
  localStorage.clear();
  globalThis.dispatchEvent(new Event('storage'));
  story = BUTTON;
  sent = [];
});

function panel(): HTMLElement {
  const el = registry
    .visiblePanels(ctx)
    .find((p) => p.id === 'soroe/pin-notes/panel')
    ?.render(ctx, document.createElement('div'));
  if (!(el instanceof HTMLElement)) throw new Error('no panel');
  if (!el.isConnected) document.body.replaceChildren(el);
  return el;
}

function tool(): HTMLElement {
  const el = registry
    .visibleTools(ctx, 'start')
    .find((x) => x.id === 'soroe/pin-notes/tool')
    ?.render(ctx);
  if (!(el instanceof HTMLElement)) throw new Error('no tool');
  return el;
}

const buttonNamed = (name: string): HTMLButtonElement => {
  const found = [...panel().querySelectorAll('button')].find(
    (b) => (b.getAttribute('aria-label') ?? b.textContent) === name,
  );
  if (found === undefined) throw new Error(`no button ${name}`);
  return found;
};

function textarea(): HTMLTextAreaElement {
  const el = panel().querySelector('textarea');
  if (el === null) throw new Error('no form');
  return el;
}

function add(note: string, target: Target = TARGET): void {
  listeners[PICKED]?.(target);
  textarea().value = note;
  buttonNamed('Add note').click();
}

const saved = (): unknown => JSON.parse(localStorage.getItem(KEY) ?? '[]');

test('the button and the shortcut start pointing, and stop it', () => {
  tool().click();
  expect(sent).toEqual([[PICK, true]]);
  expect(tool().getAttribute('aria-pressed')).toBe('true');
  shortcut?.();
  expect(sent[1]).toEqual([PICK, false]);
  tool().click();
  listeners[PICKED]?.();
  expect(tool().getAttribute('aria-pressed')).toBe('false');
  tool().click();
  listeners['storyChanged']?.();
  expect(tool().getAttribute('aria-pressed')).toBe('false');
  expect(panel().textContent).toContain('Point at an element');
});

test('a picked element opens the form; the note is kept and pinned', () => {
  listeners[PICKED]?.(TARGET);
  expect(sent).toEqual([
    ['togglePanel', true],
    ['setSelectedPanel', 'soroe/pin-notes/panel'],
  ]);
  buttonNamed('Add note').click(); // nothing written yet
  expect(saved()).toEqual([]);
  textarea().value = ' Too small ';
  textarea().dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true }),
  );
  expect(saved()).toEqual([
    {
      ...TARGET,
      storyId: BUTTON.id,
      story: 'Button / Primary',
      importPath: 'src/Button.stories.tsx',
      url: location.href,
      note: 'Too small',
    },
  ]);
  expect(sent.at(-1)).toEqual([SHOW, [{ number: 1, selector: '#save' }]]);
  expect(panel().querySelector('textarea')).toBeNull();
  expect(panel().querySelector('li')?.textContent).toContain('Too small');
});

test('what is being written survives another story, another element and a deleted note', () => {
  add('First');
  listeners[PICKED]?.(TARGET);
  textarea().value = 'Half writ';
  buttonNamed('Delete note: First').click();
  expect(textarea().value).toBe('Half writ');
  story = CARD;
  expect(textarea().value).toBe('Half writ');
  listeners[PICKED]?.({ ...TARGET, selector: 'p' });
  expect(textarea().value).toBe('Half writ');
  textarea().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  expect(panel().querySelector('textarea')).toBeNull();
});

test('every story has its own pins, and its notes come first', () => {
  add('On the button');
  story = CARD;
  add('On the card');
  expect(sent.at(-1)).toEqual([SHOW, [{ number: 1, selector: '#save' }]]);
  expect([...panel().querySelectorAll('h3')].map((x) => x.textContent)).toEqual([
    'Card / Plain',
    'Button / Primary',
  ]);
  buttonNamed('Button / Primary').click();
  expect(sent.at(-1)).toEqual(['selectStory', BUTTON.id]);
  listeners[READY]?.('other--story');
  expect(sent.at(-1)).toEqual([SHOW, []]);
});

test('Delete all asks once more', () => {
  add('One');
  buttonNamed('Delete all').click();
  buttonNamed('Really delete all?').dispatchEvent(new Event('blur'));
  buttonNamed('Delete all').click();
  expect(saved()).toHaveLength(1);
  buttonNamed('Really delete all?').click();
  expect(saved()).toEqual([]);
});

test('notes of another tab appear; what is not a note is left out', () => {
  add('Mine');
  const [mine] = saved() as Note[];
  localStorage.setItem(KEY, JSON.stringify([mine, { ...mine, note: 'Theirs' }, { note: 1 }, null]));
  globalThis.dispatchEvent(new Event('storage'));
  expect(panel().querySelectorAll('li')).toHaveLength(2);
  localStorage.setItem(KEY, '{}');
  globalThis.dispatchEvent(new Event('storage'));
  expect(panel().querySelectorAll('li')).toHaveLength(0);
});

test('Markdown: one heading per story, and a link that brackets do not cut', () => {
  const note: Note = {
    ...TARGET,
    storyId: BUTTON.id,
    story: 'Button / Primary',
    importPath: 'src/Button.stories.tsx',
    url: 'http://localhost:6006/?path=/story/button--primary&args=label:a(b)',
    note: 'Too small\nand too gray',
  };
  const copied = toMarkdown([
    note,
    { ...note, storyId: CARD.id, story: 'Card / Plain', importPath: 'src/Card.stories.tsx' },
    { ...note, note: 'Again', text: '', selector: 'p`' },
  ]);
  expect(copied).toStartWith(`### Button / Primary

\`src/Button.stories.tsx\`

1. Too small
   and too gray
   - Element: \`button#save\` “Save”, \`#save\`
   - Canvas: 800×600, [Open the story](http://localhost:6006/?path=/story/button--primary&args=label:a%28b%29)
2. Again
   - Element: \`button#save\`, \`p'\`
`);
  expect(copied.match(/^### .*/gmu)).toEqual(['### Button / Primary', '### Card / Plain']);
});

test('Copy as Markdown writes to the clipboard', async () => {
  add('One');
  let copied = '';
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: async (text: string) => {
        copied = text;
      },
    },
  });
  buttonNamed('Copy as Markdown').click();
  await Bun.sleep(1);
  expect(copied).toContain('1. One');
});
