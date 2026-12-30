/** The settings pages for the previewed components: their language and theme, apart from the UI's. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';

import type { Globals, GlobalType } from '../../../src/shared/types';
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

type Ready = {
  globalTypes?: Record<string, GlobalType>;
  initialGlobals?: Globals;
  locales?: Record<string, string>;
};

/** The canvas (re)loads; `globals` and what was kept in the browser stay as they are. */
async function ready({
  globalTypes = {},
  initialGlobals = {},
  locales = {},
}: Ready): Promise<void> {
  deliver({ type: 'previewReady', globalTypes, initialGlobals, locales }, booted.preview.win);
  await flush();
}

/** Forgets the globals in use, like opening the catalog again. */
async function newVisit(): Promise<void> {
  const { state } = await import('../../../src/ui/manager/state');
  state.globals = {};
}

const kept = (): unknown => JSON.parse(localStorage.getItem('soroe:componentGlobals') ?? '{}');

async function open(tab: 'language' | 'theme'): Promise<void> {
  booted.api.changeSettingsTab(tab);
  await flush();
}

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

const LANGUAGE = 'Language of the components';
const THEME = 'Theme of the components';
const UI_THEME = 'Theme of the catalog UI';

const LOCALES = { en: 'English', ja: '日本語' };
const THEMES: GlobalType = {
  toolbar: {
    items: [
      { value: 'light', title: 'Light' },
      { value: 'dark', title: 'Dark' },
    ],
  },
};

beforeAll(async () => {
  booted = await bootManager({
    url: '/?path=/settings/language',
    entries: [entry('Button', 'Primary')],
  });
});

describe('language of the components', () => {
  test('a project without languages is told how to declare them', () => {
    expect($$('.soroe-setting h2').map((el) => el.textContent)).toEqual([
      'Language of the catalog UI',
      LANGUAGE,
    ]);
    expect($('.soroe-setting a').getAttribute('href')).toBe(
      'https://aozame-io.github.io/soroe/addons/bundled/i18n',
    );
  });

  test("the i18n addon's locales are offered, each marked with its language", async () => {
    await ready({ initialGlobals: { locale: 'en' }, locales: LOCALES });
    expect(options(LANGUAGE)).toEqual(['English', '日本語']);
    expect(checked(LANGUAGE)).toBe('English');
    expect([...group(LANGUAGE).querySelectorAll('label')].map((el) => el.lang)).toEqual([
      'en',
      'ja',
    ]);
  });

  test('a choice is a global of the stories, and leaves the UI alone', async () => {
    booted.preview.posted.length = 0;
    await pick(LANGUAGE, '日本語');
    expect(JSON.stringify(booted.preview.posted)).toContain(
      '"type":"setGlobals","globals":{"locale":"ja"}}',
    );
    expect(checked(LANGUAGE)).toBe('日本語');
    expect(location.search).toContain('globals=locale:ja');
    expect(document.documentElement.lang).toBe('en');
    expect(localStorage.getItem('soroe:locale')).toBeNull();
  });

  test('it is kept for the next visit, where a link that names a language wins', async () => {
    await newVisit();
    await ready({ initialGlobals: { locale: 'en' }, locales: LOCALES });
    expect(checked(LANGUAGE)).toBe('日本語');

    const { state } = await import('../../../src/ui/manager/state');
    state.globals = { locale: 'fr' };
    await ready({ initialGlobals: { locale: 'en' }, locales: { ...LOCALES, fr: 'Français' } });
    expect(checked(LANGUAGE)).toBe('Français');
  });

  test('a language that the project does not have is not brought back', async () => {
    await newVisit();
    await ready({ initialGlobals: { locale: 'en' }, locales: { en: 'English', de: 'Deutsch' } });
    expect(checked(LANGUAGE)).toBe('English');
  });

  test("the project's own language is no choice to keep", async () => {
    expect(kept()).toEqual({ locale: 'ja' });
    await ready({ initialGlobals: { locale: 'en' }, locales: LOCALES });
    await pick(LANGUAGE, '日本語');
    await pick(LANGUAGE, 'English');
    expect(kept()).toEqual({});
  });

  test('a `locale` menu in globalTypes comes first', async () => {
    const locale: GlobalType = { toolbar: { items: ['en', 'fr'] } };
    await ready({ globalTypes: { locale }, initialGlobals: { locale: 'en' }, locales: LOCALES });
    expect(options(LANGUAGE)).toEqual(['en', 'fr']);
  });
});

describe("the browser's language on a first visit", () => {
  const START: Ready = { initialGlobals: { locale: 'en' }, locales: LOCALES };
  const browser = (...languages: string[]): void => {
    Object.defineProperty(navigator, 'languages', { configurable: true, value: languages });
  };
  const inUse = (): unknown => booted.api.getUserGlobals()['locale'];

  beforeAll(() => {
    browser('ja-JP', 'en-US');
  });
  afterAll(async () => {
    browser('en-US');
    const { addons } = await import('../../../src/ui/manager/storybookApi');
    addons.setConfig({ componentLocale: undefined });
    await newVisit();
    localStorage.removeItem('soroe:componentGlobals');
  });

  test('is not used unless the project asks for it', async () => {
    await newVisit();
    await ready(START);
    expect(inUse()).toBe('en');
    expect(options(LANGUAGE)).toEqual(['English', '日本語']);
  });

  test('picks the closest declared language, and the link says which', async () => {
    const { addons } = await import('../../../src/ui/manager/storybookApi');
    addons.setConfig({ componentLocale: 'browser' });
    await newVisit();
    await ready(START);
    expect(inUse()).toBe('ja');
    expect(location.search).toContain('globals=locale:ja');
    expect(options(LANGUAGE)).toEqual(['Automatic (日本語)', 'English', '日本語']);
    expect(checked(LANGUAGE)).toBe('Automatic (日本語)');
    expect(kept()).toEqual({});
  });

  test("the user's own choice wins, also when it is the project's language", async () => {
    await pick(LANGUAGE, 'English');
    expect(location.search).toContain('globals=locale:en');
    await newVisit();
    await ready(START);
    expect([inUse(), checked(LANGUAGE)]).toEqual(['en', 'English']);

    await pick(LANGUAGE, 'Automatic (日本語)');
    expect([inUse(), checked(LANGUAGE)]).toEqual(['ja', 'Automatic (日本語)']);
    expect(kept()).toEqual({});
  });

  test('a pick in the toolbar is a choice too', async () => {
    const { updateChoice } = await import('../../../src/ui/manager/componentChoices');
    updateChoice('locale', 'en');
    await newVisit();
    await ready(START);
    expect(inUse()).toBe('en');
    localStorage.removeItem('soroe:componentGlobals');
  });

  test("a link's language wins, also the project's own, and when the canvas reloads", async () => {
    const { state } = await import('../../../src/ui/manager/state');
    state.globals = { locale: 'en' };
    await ready(START);
    await ready(START);
    expect(inUse()).toBe('en');
  });

  test("a browser in another language gets the project's", async () => {
    browser('fr-FR');
    await newVisit();
    await ready(START);
    expect(inUse()).toBe('en');
    expect(options(LANGUAGE)[0]).toBe('Automatic (English)');
  });
});

describe('theme', () => {
  const mode = (): string | undefined => document.documentElement.dataset['soroeTheme'];

  test('a project without themes is told how to declare them', async () => {
    await ready({});
    await open('theme');
    expect($('.soroe-setting a').getAttribute('href')).toBe(
      'https://aozame-io.github.io/soroe/essentials/themes',
    );
  });

  test('the UI has light, dark and automatic, without touching the components', async () => {
    await ready({ globalTypes: { theme: THEMES }, initialGlobals: { theme: 'light' } });
    await open('theme');
    expect(options(UI_THEME)).toEqual(['Automatic (Light)', 'Light', 'Dark']);
    expect(checked(UI_THEME)).toBe('Automatic (Light)');
    await pick(UI_THEME, 'Dark');
    expect([mode(), checked(UI_THEME), checked(THEME)]).toEqual(['dark', 'Dark', 'Light']);
  });

  test('white or off-white is a choice apart, told to the canvas', async () => {
    const SHADE = 'Light background';
    const { dataset } = document.documentElement;
    expect(options(SHADE)).toEqual(['Off-white', 'White']);
    expect([dataset['soroeLight'], checked(SHADE)]).toEqual([undefined, 'Off-white']);
    await pick(SHADE, 'White');
    expect([dataset['soroeLight'], checked(SHADE), mode()]).toEqual(['white', 'White', 'dark']);
    expect(localStorage.getItem('soroe:lightShade')).toBe('"white"');
    expect(booted.preview.posted.at(-1)).toMatchObject({ type: 'setColorMode', shade: 'white' });
    await pick(SHADE, 'Off-white');
    expect([dataset['soroeLight'], checked(SHADE)]).toEqual([undefined, 'Off-white']);
  });

  test("dark for a project with a light theme keeps the project's brand, not its colors", async () => {
    const { addons } = await import('../../../src/ui/manager/storybookApi');
    const { create } = await import('../../../src/theming');
    addons.setConfig({
      theme: create({ base: 'light', brandTitle: 'Acme UI', appBg: '#fedcba' }),
    });
    await flush();
    expect(mode()).toBe('dark');
    expect(document.documentElement.getAttribute('style')).not.toContain('#fedcba');
    expect($('#app').textContent).toContain('Acme UI');

    await pick(UI_THEME, 'Automatic (Light)');
    expect(mode()).toBe('light');
    expect(document.documentElement.getAttribute('style')).toContain('#fedcba');
  });

  test('the components have the themes of the project', async () => {
    await pick(THEME, 'Dark');
    expect([mode(), checked(UI_THEME), checked(THEME)]).toEqual([
      'light',
      'Automatic (Light)',
      'Dark',
    ]);
    expect(kept()).toEqual({ theme: 'dark' });
    await newVisit();
    await ready({ globalTypes: { theme: THEMES }, initialGlobals: { theme: 'light' } });
    expect(checked(THEME)).toBe('Dark');
  });

  test('the toolbar menu shows the same value, and updates the kept one', async () => {
    const { updateChoice } = await import('../../../src/ui/manager/componentChoices');
    updateChoice('theme', 'light');
    expect(kept()).toEqual({});
    // nothing kept: a pick in the toolbar lasts as long as the URL, as in Storybook
    updateChoice('theme', 'dark');
    expect(kept()).toEqual({});
  });
});
