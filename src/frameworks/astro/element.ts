/**
 * `<soroe-astro>`: shows the server-rendered HTML of an `.astro` component in the preview.
 * Every renderer can mount a custom element, so Astro stories work next to React / Preact /
 * Vue islands, and decorators can wrap them.
 *
 * In a static build the HTML of each story's initial args is prerendered (`astro/<key>.json`);
 * in `soroe dev` any args are rendered on demand by the dev server.
 */
import {
  isAstroResult,
  RENDER_ENDPOINT,
  requestKey,
  SAVES,
  STATIC_DIR,
  toRequest,
  UNREAD_FILE,
  type AstroResult,
  type AstroStub,
} from './key';

const TAG = 'soroe-astro';
const STYLE_ATTR = 'data-soroe-astro-style';

let manifest: Promise<Set<string> | undefined> | undefined;

/** Keys prerendered by a static build (`astro/index.json`); `undefined` under the dev server. */
function prerendered(): Promise<Set<string> | undefined> {
  manifest ??= (async () => {
    try {
      const res = await fetch(`./${STATIC_DIR}/index.json`);
      if (!res.ok) return undefined;
      const keys: unknown = await res.json();
      return Array.isArray(keys) ? new Set(keys.filter((k) => typeof k === 'string')) : undefined;
    } catch {
      return undefined;
    }
  })();
  return manifest;
}

/** Why the build could not read the stories of some files. */
async function unreadFiles(): Promise<string[]> {
  try {
    const res = await fetch(`./${STATIC_DIR}/${UNREAD_FILE}`);
    const list: unknown = res.ok ? await res.json() : [];
    return Array.isArray(list) ? list.filter((text) => typeof text === 'string') : [];
  } catch {
    return [];
  }
}

async function request(body: string, key: string): Promise<Response> {
  const keys = await prerendered();
  if (keys === undefined)
    return fetch(RENDER_ENDPOINT, {
      method: 'POST',
      body,
      headers: { 'content-type': 'application/json' },
    });
  if (keys.has(key)) return fetch(`./${STATIC_DIR}/${key}.json`);
  const unread = await unreadFiles();
  if (unread.length > 0)
    throw new Error(`astro: the build could not read these stories.\n${unread.join('\n')}`);
  throw new Error(
    "astro: a static build only has each story's initial args. Change args of .astro stories in `soroe dev`.",
  );
}

async function fetchResult(body: string, key: string): Promise<AstroResult> {
  const res = await request(body, key);
  if (!res.ok) throw new Error(`astro: render failed (${res.status})\n${await res.text()}`);
  const json: unknown = await res.json();
  if (isAstroResult(json)) return json;
  // A static build wrote the error of a story that threw while it was drawn
  const failed: unknown =
    typeof json === 'object' && json !== null ? Reflect.get(json, 'error') : undefined;
  throw new Error(
    typeof failed === 'string' ? failed : 'astro: unexpected response from the render endpoint',
  );
}

function applyCss(css: string[]): void {
  const text = css.join('\n');
  const prev = document.head.querySelector(`style[${STYLE_ATTR}]`);
  if (prev?.textContent === text) return;
  const el = prev ?? document.createElement('style');
  el.setAttribute(STYLE_ATTR, '');
  el.textContent = text;
  if (prev === null) document.head.append(el);
}

/** How often a stand-in of an `.astro` file has run: again after each save of one (dev). */
function astroSaves(): number {
  const count: unknown = Reflect.get(globalThis, Symbol.for(SAVES));
  return typeof count === 'number' ? count : 0;
}

export class AstroElement extends HTMLElement {
  #component: AstroStub | undefined;
  #props: Record<string, unknown> = {};
  #last = '';
  #saves = 0;
  /** Settles when the latest HTML is in place (the renderer awaits it before `play`). */
  ready: Promise<void> = Promise.resolve();

  get component(): AstroStub | undefined {
    return this.#component;
  }

  set component(value: AstroStub | undefined) {
    this.#component = value;
    this.#update();
  }

  get props(): Record<string, unknown> {
    return this.#props;
  }

  set props(value: Record<string, unknown>) {
    this.#props = value;
    this.#update();
  }

  #update(): void {
    const stub = this.#component;
    if (stub === undefined) return;
    const req = toRequest(stub.id, this.#props);
    const body = JSON.stringify(req);
    // After a save of an `.astro` file the same request gives other HTML
    const saves = astroSaves();
    if (body === this.#last && saves === this.#saves) return;
    this.#last = body;
    this.#saves = saves;
    this.ready = this.#show(body, requestKey(req));
  }

  async #show(body: string, key: string): Promise<void> {
    // `component` and `props` are set one after the other: ask only for what is left once both are in
    // (a static build has no HTML for the component without its args).
    await Promise.resolve();
    const saves = this.#saves;
    const latest = (): boolean => this.#last === body && this.#saves === saves;
    if (!latest()) return;
    const result = await fetchResult(body, key);
    if (!latest()) return;
    applyCss(result.css);
    // The HTML comes from this project's own dev server or static build (the component's own output)
    this.innerHTML = result.html;
  }
}

export function defineAstroElement(): void {
  if (customElements.get(TAG) === undefined) customElements.define(TAG, AstroElement);
}

/** Waits until every `<soroe-astro>` inside `el` shows its HTML (rethrows render errors). */
export async function astroReady(el: HTMLElement): Promise<void> {
  const elements = [...el.querySelectorAll(TAG)].filter((e) => e instanceof AstroElement);
  await Promise.all(elements.map((e) => e.ready));
}

export const ASTRO_TAG = TAG;
