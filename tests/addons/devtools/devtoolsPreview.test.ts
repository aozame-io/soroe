/** The preview half of the devtools addon, driven through its hooks (happy-dom). */
import { describe, expect, spyOn, test } from 'bun:test';

import type { PreviewApi } from '../../../src/previewApi';
import type { StoryContext } from '../../../src/shared/types';
import { TIP, type TipDelay } from '../../../src/ui/addons/devtools/shared';
import { flush, setupDom } from '../../support/dom';

setupDom('<div id="storybook-root"></div>');

describe('preview half', () => {
  type Hook = (context: StoryContext) => unknown;

  test('follows the globals: media rules, matchMedia, color-scheme, animations, inspect', async () => {
    const originals = { ...console };
    spyOn(console, 'warn').mockImplementation(() => undefined);
    const { default: addon } = await import('../../../src/ui/addons/devtools/preview');
    const decorator = addon.decorators?.[0];
    if (decorator === undefined) throw new Error('no decorator');
    const contextOf = (globals: Record<string, unknown>, viewMode = 'story') =>
      ({ globals, viewMode, parameters: {} }) as unknown as StoryContext;
    const decorate = (context: StoryContext): unknown =>
      Reflect.apply(decorator, undefined, [() => 'story', context]);
    // Without a canvas (unit tests of stories) it does nothing.
    expect(decorate(contextOf({ rendering: { colorScheme: 'dark' } }))).toBe('story');

    document.head.innerHTML =
      '<meta name="color-scheme" content="light dark"><style>@media (prefers-color-scheme: dark) { #t { color: red } }</style>';
    document.body.innerHTML =
      '<picture><source media="(prefers-color-scheme: dark)"></picture><div id="t">text</div>';
    const animation = {
      playbackRate: 2,
      updatePlaybackRate(rate: number) {
        this.playbackRate = rate;
      },
    };
    let running: unknown[] = [animation];
    Object.assign(document, { getAnimations: () => running });
    const emitted: unknown[] = [];
    const hooks: Partial<Record<'rendered' | 'cleanup', Hook>> = {};
    let docs: (() => void) | undefined;
    let setDelay: ((delay: TipDelay) => void) | undefined;
    const real = globalThis.matchMedia;
    // happy-dom has no CSSImportRule, and gives a sheet's media as text
    class FakeImport {
      media = { mediaText: 'print' };
      styleSheet = null;
    }
    Reflect.set(globalThis, 'CSSImportRule', FakeImport);
    [...document.styleSheets].forEach((sheet) => {
      Object.defineProperty(sheet, 'media', { value: { mediaText: '' } });
    });
    try {
      addon.setup?.({
        emit: (event: string, messages: unknown) => {
          emitted.push([event, messages]);
        },
        on: (event: string, fn: typeof setDelay) => {
          if (event === TIP) setDelay = fn;
        },
        onStoryRendered: (fn: Hook) => {
          hooks.rendered = fn;
        },
        onStoryCleanup: (fn: Hook) => {
          hooks.cleanup = fn;
        },
        onDocsRendered: (fn: () => void) => {
          docs = fn;
        },
      } as unknown as PreviewApi);
      const source = document.querySelector('source');
      const mediaOf = (): string[] =>
        [...document.styleSheets].flatMap((sheet) =>
          [...sheet.cssRules].map((r) => (r instanceof CSSMediaRule ? r.media.mediaText : '')),
        );
      const before = mediaOf();
      expect(before.join('')).toContain('prefers-color-scheme');
      const query = matchMedia('(prefers-color-scheme: dark)');
      const seen: string[] = [];
      const listener = (e: Event): void => {
        seen.push(`listener ${String((e as MediaQueryListEvent).matches)}`);
      };
      query.addEventListener('change', listener);
      // oxlint-disable-next-line unicorn/prefer-add-event-listener -- onchange そのものを試す
      query.onchange = (e) => {
        seen.push(`onchange ${String(e.matches)}`);
      };
      expect(query.onchange).not.toBeNull();

      const dark = contextOf({ rendering: { colorScheme: 'dark', animationSpeed: 0.5 } });
      decorate(dark);
      await hooks.rendered?.(dark);
      expect(query.matches).toBe(true);
      expect(seen).toEqual(['onchange true', 'listener true']);
      expect(source?.getAttribute('media')).toBe('(min-width: 0px)');
      expect(mediaOf()).not.toEqual(before);
      expect(document.documentElement.style.colorScheme).toBe('dark');
      expect(animation.playbackRate).toBe(1);

      // Styles added while the story is shown
      const late = document.createElement('source');
      late.setAttribute('media', '(prefers-color-scheme: light)');
      document.querySelector('picture')?.append(late);
      document.head.querySelector('style')?.dispatchEvent(new Event('load'));
      await flush();
      expect(late.getAttribute('media')).toBe('(max-width: -1px)');
      running = [];
      await flush(40);

      // Docs pages show the stories as they are
      running = [animation];
      await flush(40);
      docs?.();
      expect(animation.playbackRate).toBe(1);
      expect(source?.getAttribute('media')).toBe('(prefers-color-scheme: dark)');
      expect(mediaOf()).toEqual(before);
      expect(document.documentElement.style.colorScheme).toBe('');
      expect(query.matches).toBe(false);
      // oxlint-disable-next-line unicorn/prefer-add-event-listener -- onchange そのものを試す
      query.onchange = null;
      query.removeEventListener('change', listener);
      const old = (): void => {
        seen.push('old');
      };
      // oxlint-disable-next-line typescript/no-deprecated -- 古いライブラリが使う
      query.addListener(old);
      // oxlint-disable-next-line typescript/no-deprecated -- 古いライブラリが使う
      query.removeListener(old);
      const count = seen.length;
      decorate(dark);
      decorate(contextOf({ rendering: { colorScheme: 'dark' } }, 'docs'));
      expect(seen).toHaveLength(count);

      // The element is found inside its shadow root
      const host = document.createElement('div');
      const shadow = host.attachShadow({ mode: 'open' });
      shadow.innerHTML =
        '<p class="a b c d" style="background: black; background-image: none; opacity: 1; display: flex; gap: 4px; padding: 1px 2px; --a: red; --b: 1px; color: var(--a); margin: var(--b)">Hi</p>';
      Object.assign(shadow, { adoptedStyleSheets: [] });
      Object.defineProperty(shadow, 'styleSheets', { value: [] });
      document.body.append(host);
      const inner = shadow.querySelector('p');
      document.elementFromPoint = () => host;
      shadow.elementFromPoint = () => inner;
      Object.assign(HTMLCanvasElement.prototype, {
        getContext: () => ({
          clearRect: () => undefined,
          fillRect: () => undefined,
          getImageData: () => ({ data: [0, 0, 0, 255] }),
        }),
      });
      setDelay?.(0);
      await hooks.rendered?.(contextOf({ inspect: true }));
      // What draws the box is read when Inspect is first turned on
      await import('#ui/inspect');
      await flush();
      document.dispatchEvent(new PointerEvent('pointermove', { clientX: 1, clientY: 1 }));
      const label = (): string => document.querySelector('[data-soroe-inspect]')?.textContent ?? '';
      expect(label()).toContain('p.a.b.c…');
      expect(label()).toContain('padding1 2 1 2');
      expect(label()).toContain('Contrast1.00 ✕ AA');
      expect(label()).toContain('gap4px (flex)');
      expect(label()).toContain('--ared--b1px');
      globalThis.dispatchEvent(new Event('scroll'));
      expect(label()).toContain('p.a.b.c…');
      document.dispatchEvent(new PointerEvent('pointerleave'));
      expect(label()).toBe('');
      await hooks.cleanup?.(contextOf({}));
      expect(document.querySelector('[data-soroe-inspect]')).toBeNull();
      await hooks.rendered?.(contextOf({ inspect: false }));

      console.warn('careful');
      await flush(80);
      expect(emitted).toEqual([['soroe/devtools/console', [{ level: 'warn', text: 'careful' }]]]);
    } finally {
      globalThis.matchMedia = real;
      Object.assign(console, originals);
    }
  });
});
