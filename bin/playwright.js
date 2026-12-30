// @ts-check
/**
 * `@soroe/soroe/playwright`: Playwright の試験でストーリーを開き、準備できるまで待つ。
 *
 * Playwright は Node で動くので、bin/vitest.js と同じく **Node で読める素の JS で書く**。型は src/playwright.ts。
 * 開くのは `iframe.html?id=…`（Storybook の「Stories in end-to-end tests」と同じ開き方）。
 */

/** `soroe test` の既定と同じ */
const TIMEOUT = 15_000;
/** 描画と play が終わると、結果が入る（src/ui/preview/runtime.ts） */
const OPENED = 'globalThis.__SOROE__?.opened';

/** src/shared/csf/urlArgs.ts が受け取る文字と色 */
const SAFE = /^[a-zA-Z0-9 _-]*$/u;
const DECIMAL = /^-?[0-9]+\.[0-9]+$/u;
const HEX = /^#(?:[a-f0-9]{3,4}|[a-f0-9]{6}|[a-f0-9]{8})$/iu;

/**
 * @param {unknown} value
 * @returns {string | undefined} URL に書けない値は undefined
 */
function written(value) {
  if (value === null || value === undefined || typeof value === 'boolean')
    return `!${String(value)}`;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value !== 'string') return undefined;
  if (HEX.test(value)) return `!hex(${value.slice(1)})`;
  return SAFE.test(value) || DECIMAL.test(value) ? value : undefined;
}

/**
 * `args=`・`globals=` の値。カタログは URL の読めない値を黙って捨てるので、ここで止める。
 *
 * @param {'args' | 'globals'} option
 * @param {Record<string, unknown>} values
 * @returns {string}
 */
export function urlParam(option, values) {
  /** @type {string[]} */
  const parts = [];
  /** @type {(path: string, value: unknown) => void} */
  const add = (path, value) => {
    if (Array.isArray(value) && value.length > 0) {
      value.forEach((item, i) => {
        add(`${path}[${String(i)}]`, item);
      });
      return;
    }
    const plain =
      typeof value === 'object' &&
      value !== null &&
      Object.getPrototypeOf(value) === Object.prototype;
    const keys = plain ? Object.entries(value) : [];
    if (keys.length > 0 && keys.every(([key]) => key !== '' && SAFE.test(key))) {
      keys.forEach(([key, item]) => {
        add(`${path}.${key}`, item);
      });
      return;
    }
    const text = written(value);
    if (text === undefined)
      throw new Error(
        `gotoStory: ${option}.${path} cannot be written in the catalog's URL, which takes numbers, booleans, null, hex colors and text of letters, digits, spaces, "_" and "-". Write a story with this value and open that one.`,
      );
    parts.push(`${path}:${text}`);
  };
  Object.entries(values).forEach(([key, value]) => {
    if (key === '' || !SAFE.test(key))
      throw new Error(`gotoStory: "${key}" cannot be a key of ${option} in the catalog's URL.`);
    add(key, value);
  });
  return parts.join(';');
}

/**
 * @param {import('../src/shared/types.ts').StoryIndex} index
 * @returns {{ id: string, title: string, path: string }[]}
 */
function storiesIn(index) {
  return Object.values(index.entries)
    .filter((entry) => entry.type === 'story')
    .map(({ id, title, name }) => ({ id, title, path: `${title}/${name}` }));
}

/**
 * サイドバーで見える名前（`Components/Button/Primary`）から id を探す。
 *
 * @template Root
 * @param {import('../src/playwright.ts').StoryPage<Root>} page
 * @param {string} name
 * @param {string} address
 * @param {number} timeout
 * @returns {Promise<string>}
 */
async function idOf(page, name, address, timeout) {
  const response = await page.request.get(address, { timeout });
  if (!response.ok())
    throw new Error(
      `gotoStory: the catalog answered ${String(response.status())} for ${address}. Is baseURL (or the url option) the address of the catalog?`,
    );
  const index = /** @type {import('../src/shared/types.ts').StoryIndex} */ (await response.json());
  const stories = storiesIn(index);
  const same = name.toLowerCase();
  const found = stories.find((story) => story.path.toLowerCase() === same);
  if (found !== undefined) return found.id;
  const near = stories.filter((story) => same.startsWith(`${story.title.toLowerCase()}/`));
  const hint =
    near.length > 0
      ? `Its component has: ${near.map((story) => story.path).join(', ')}`
      : 'Write it as in the sidebar, such as "Components/Button/Primary", or take the id from the URL';
  throw new Error(`gotoStory: no story is named "${name}". ${hint}.`);
}

/**
 * @template Root
 * @param {import('../src/playwright.ts').StoryPage<Root>} page
 * @param {string} story
 * @param {import('../src/playwright.ts').GotoStoryOptions} [options]
 * @returns {Promise<Root>}
 */
export async function gotoStory(page, story, options = {}) {
  const { args = {}, globals = {}, url, timeout = TIMEOUT } = options;
  /** url が無ければ相対のまま渡し、Playwright が baseURL につなぐ */
  const base = url === undefined ? './' : `${url.replace(/\/+$/u, '')}/`;
  const query = new URLSearchParams({ viewMode: 'story' });
  // id に `/` は入らない
  query.set(
    'id',
    story.includes('/') ? await idOf(page, story, `${base}index.json`, timeout) : story,
  );
  [
    ['args', urlParam('args', args)],
    ['globals', urlParam('globals', globals)],
  ].forEach(([key, value]) => {
    if (value !== '') query.set(key ?? '', value ?? '');
  });

  /** @type {string[]} */
  const errors = [];
  /** @param {Error} error */
  const listener = (error) => {
    errors.push(error.message);
  };
  page.on('pageerror', listener);
  try {
    // MSW の service worker は初回にページを読み直すことがある。load まで待つと、そこで途切れる
    const response = await page.goto(`${base}iframe.html?${query.toString()}`, {
      waitUntil: 'commit',
      timeout,
    });
    if (response !== null && !response.ok())
      throw new Error(
        `gotoStory: the catalog answered ${String(response.status())} for iframe.html. Is baseURL (or the url option) the address of the catalog?`,
      );
    /** @type {unknown} */
    let opened;
    try {
      const handle = await page.waitForFunction(OPENED, undefined, { timeout });
      opened = await handle.jsonValue();
    } catch (error) {
      if (!(error instanceof Error) || error.name !== 'TimeoutError') throw error;
      const seen = errors.length > 0 ? ` Errors on the page:\n${errors.join('\n')}` : '';
      throw new Error(
        `gotoStory: "${story}" was not ready after ${String(timeout)} ms. Its play function may still run, or the page is not a Soroe catalog of this version.${seen}`,
        { cause: error },
      );
    }
    if (typeof opened === 'object' && opened !== null && 'error' in opened)
      throw new Error(`gotoStory: "${story}" failed: ${String(opened.error)}`);
  } finally {
    page.off('pageerror', listener);
  }
  return page.locator('#storybook-root');
}
