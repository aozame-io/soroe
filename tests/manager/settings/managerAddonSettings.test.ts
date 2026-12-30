/** What the themes and dark mode addons put on the Theme settings page. */
import { beforeAll, expect, test } from 'bun:test';

import { isRecord } from '../../../src/shared/guards';
import { readStore } from '../../../src/ui/addons/darkMode/shared';
import { THEMES_EVENT } from '../../../src/ui/addons/themes/shared';
import { deliver, flush, setupDom } from '../../support/dom';
import {
  $,
  $$,
  type Boot,
  bootManager,
  entry,
  managerConfigScript,
} from '../../support/managerBoot';

setupDom(managerConfigScript());

let booted: Boot;

const group = (label: string): HTMLElement => $(`[role="radiogroup"][aria-label="${label}"]`);
const options = (label: string): string[] =>
  [...group(label).querySelectorAll('label')].map((el) => el.textContent);
const checked = (label: string): string | undefined =>
  [...group(label).querySelectorAll('input')].find((el) => el.checked)?.closest('label')
    ?.textContent;

async function pick(label: string, option: string): Promise<void> {
  const found = [...group(label).querySelectorAll('label')].find((el) => el.textContent === option);
  found?.querySelector('input')?.click();
  await flush();
}

async function announce(themes: string[], defaultTheme: string): Promise<void> {
  deliver(
    { type: 'addonEvent', event: THEMES_EVENT, args: [{ themes, defaultTheme }] },
    booted.preview.win,
  );
  await flush();
}

const UI = 'Theme of the catalog UI';
const SHADE = 'Light background';
const CANVAS = 'Light or dark components';
const THEME = 'Theme of the components';

const uiMode = (): string | undefined => document.documentElement.dataset['soroeTheme'];
/** The last mode docs pages were told. */
const docsMode = (): unknown =>
  booted.preview.posted.filter(isRecord).findLast((msg) => msg['type'] === 'setColorMode')?.[
    'mode'
  ];
/** The last mode the stories were told. */
const storyMode = (): unknown => booted.api.getChannel().last('DARK_MODE')?.[0];

beforeAll(async () => {
  await import('../../../src/ui/addons/themes/manager');
  await import('../../../src/ui/addons/darkMode/manager');
  booted = await bootManager({
    url: '/?path=/settings/theme',
    entries: [entry('Button', 'Primary'), entry('Card', 'Basic')],
  });
  deliver({ type: 'previewReady', globalTypes: {}, initialGlobals: {} }, booted.preview.win);
  await flush();
});

test('the story behind the page is drawn, for its themes', () => {
  expect(JSON.stringify(booted.preview.posted)).toContain('"id":"button--primary"');
});

test('themes: those the decorator announced', async () => {
  await announce(['Indigo', 'Forest'], 'Indigo');
  expect(options(THEME)).toEqual(['Indigo', 'Forest']);
  // Light or dark comes before the project's own themes
  expect($$('.soroe-setting h2').map((el) => el.textContent)).toEqual([UI, SHADE, CANVAS, THEME]);
  expect(checked(THEME)).toBe('Indigo');
  await pick(THEME, 'Forest');
  expect(checked(THEME)).toBe('Forest');
  expect(booted.api.getGlobals()['theme']).toBe('Forest');
});

test('themes: the choice comes back on the next visit, once the themes are known', async () => {
  const { state } = await import('../../../src/ui/manager/state');
  state.globals = {};
  await announce(['Other', 'Else'], 'Other');
  expect(booted.api.getGlobals()['theme']).toBeUndefined();
  await announce(['Indigo', 'Forest'], 'Indigo');
  expect(booted.api.getGlobals()['theme']).toBe('Forest');
});

test('dark mode: the settings and the addon’s button share one mode', async () => {
  expect(checked(UI)).toBe('Automatic (Light)');
  await pick(UI, 'Dark');
  expect(readStore()).toMatchObject({ current: 'dark', userHasExplicitlySetTheTheme: true });
  expect([uiMode(), checked(UI), storyMode()]).toEqual(['dark', 'Dark', true]);
  expect(localStorage.getItem('soroe:colorMode')).toBeNull();
});

test('dark mode: the components can have a mode of their own', async () => {
  expect(options(CANVAS)).toEqual(['Same as the catalog UI', 'Light', 'Dark']);
  expect(checked(CANVAS)).toBe('Same as the catalog UI');
  await pick(CANVAS, 'Light');
  expect([uiMode(), storyMode(), docsMode()]).toEqual(['dark', false, 'light']);
  await pick(UI, 'Light');
  await pick(CANVAS, 'Dark');
  expect([uiMode(), storyMode(), docsMode()]).toEqual(['light', true, 'dark']);
});

test('dark mode: a story that switches the mode sees the switch', async () => {
  booted.api.emit('UPDATE_DARK_MODE');
  await flush();
  expect([uiMode(), storyMode(), checked(CANVAS)]).toEqual([
    'light',
    false,
    'Same as the catalog UI',
  ]);
});

test('dark mode: automatic forgets the choice', async () => {
  await pick(UI, 'Dark');
  await pick(UI, 'Automatic (Light)');
  expect(uiMode()).toBe('light');
  expect(readStore().current).toBeUndefined();
});
