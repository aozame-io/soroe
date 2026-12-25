/**
 * Shows the canvas under other conditions (dark color scheme, reduced motion, more contrast, print,
 * slower animations, larger text), like the Rendering and Animations tabs of the browser's DevTools.
 *
 * DevTools tells the browser what to report; a page cannot, so this changes the page instead: the
 * media queries of its style sheets, `matchMedia`, `color-scheme` on the root element, the playback
 * rate of its animations, and the font sizes in its styles. Everything is put back when the
 * conditions are turned off. The browser's zoom is not here: the manager sizes the canvas for it.
 */
import { emulatedMatchMedia } from './matchMedia';
import { emulateQuery, type Conditions } from './mediaQuery';
import { innerRules, rulesOf, sheetsOf, styleRoots } from './styleSheets';
import { createTextSizer } from './textSize';

export type Emulator = {
  apply: (rendering: Conditions) => void;
  /** Puts back everything, `matchMedia` too. */
  stop: () => void;
};

/** Media queries of the page as they were written, for those that were changed. */
function createMediaRewriter(text: ReturnType<typeof createTextSizer>) {
  // Held strongly while in use: the browser may otherwise make a new object for the same list.
  const lists = new Map<MediaList, string>();
  const sources = new Map<Element, string>();

  const rewriteList = (list: MediaList, rendering: Conditions): void => {
    const original = lists.get(list) ?? list.mediaText;
    const next = emulateQuery(original, rendering);
    if (next !== original) lists.set(list, original);
    if (lists.has(list) && list.mediaText !== next) list.mediaText = next;
  };

  const rewriteSheet = (sheet: CSSStyleSheet, rendering: Conditions): void => {
    if (text.ownsSheet(sheet)) return;
    rewriteList(sheet.media, rendering);
    rewriteRules(rulesOf(sheet), rendering);
  };

  const rewriteRules = (rules: CSSRule[], rendering: Conditions): void => {
    rules.forEach((rule) => {
      if (rule instanceof CSSMediaRule) rewriteList(rule.media, rendering);
      if (rule instanceof CSSImportRule) {
        rewriteList(rule.media, rendering);
        if (rule.styleSheet !== null) rewriteSheet(rule.styleSheet, rendering);
      }
      if ('style' in rule && rule.style instanceof CSSStyleDeclaration)
        text.rule(rule.style, rule instanceof CSSStyleRule ? rule.selectorText : undefined);
      rewriteRules(innerRules(rule), rendering);
    });
  };

  return {
    rewrite(rendering: Conditions): void {
      styleRoots().forEach((root) => {
        sheetsOf(root).forEach((sheet) => {
          rewriteSheet(sheet, rendering);
        });
        // <picture><source media="(prefers-color-scheme: dark)">
        root.querySelectorAll('source[media]').forEach((el) => {
          const original = sources.get(el) ?? el.getAttribute('media') ?? '';
          const next = emulateQuery(original, rendering);
          if (next !== original) sources.set(el, original);
          if (sources.has(el) && el.getAttribute('media') !== next) el.setAttribute('media', next);
        });
      });
    },
    restore(): void {
      lists.forEach((original, list) => {
        list.mediaText = original;
      });
      sources.forEach((original, el) => {
        el.setAttribute('media', original);
      });
      lists.clear();
      sources.clear();
    },
  };
}

/** `color-scheme: light dark` leaves the choice to the browser; this makes it for `light-dark()` and form controls. */
function createSchemeOverride() {
  let before: string | undefined;
  return (scheme: Conditions['colorScheme']): void => {
    const { style } = document.documentElement;
    if (before !== undefined) style.colorScheme = before;
    before = undefined;
    if (scheme === undefined) return;
    const meta = document.querySelector('meta[name="color-scheme"]')?.getAttribute('content');
    const declared = getComputedStyle(document.documentElement).colorScheme;
    const choice = declared === 'normal' || declared === '' ? (meta ?? '') : declared;
    if (!choice.includes('light') || !choice.includes('dark')) return;
    before = style.colorScheme;
    style.colorScheme = scheme;
  };
}

/** Sets the speed of every running animation on each frame, as new ones can start at any time. */
function createAnimationSpeed() {
  const rates = new Map<Animation, number>();
  let speed = 1;
  let frame: number | undefined;
  const tick = (): void => {
    const running = new Set(styleRoots().flatMap((root) => root.getAnimations()));
    [...rates.keys()].forEach((animation) => {
      if (!running.has(animation)) rates.delete(animation);
    });
    running.forEach((animation) => {
      const normal = rates.get(animation) ?? animation.playbackRate;
      rates.set(animation, normal);
      if (animation.playbackRate !== normal * speed) animation.updatePlaybackRate(normal * speed);
    });
    frame = requestAnimationFrame(tick);
  };
  return (next: number): void => {
    speed = next;
    if (next !== 1) {
      if (frame === undefined) tick();
      return;
    }
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    rates.forEach((normal, animation) => {
      animation.updatePlaybackRate(normal);
    });
    rates.clear();
  };
}

const HAS_STYLES = 'style, link, source';

/** Whether added nodes may bring style sheets: also custom elements, for their shadow roots. */
const bringsStyles = (node: Node): boolean =>
  node instanceof Element &&
  (node.matches(HAS_STYLES) ||
    node.querySelector(HAS_STYLES) !== null ||
    [node, ...node.querySelectorAll('*')].some((el) => el.shadowRoot !== null));

export function createEmulator(): Emulator {
  let current: Conditions = {};
  const text = createTextSizer();
  const media = createMediaRewriter(text);
  const setScheme = createSchemeOverride();
  const setSpeed = createAnimationSpeed();
  const own = globalThis.matchMedia;
  const query = emulatedMatchMedia(own.bind(globalThis), (asked) => emulateQuery(asked, current));
  globalThis.matchMedia = query.matchMedia;

  const isOn = (): boolean =>
    text.isOn() ||
    [current.colorScheme, current.reducedMotion, current.contrast, current.media].some(
      (v) => v !== undefined,
    );
  const rewrite = (): void => {
    if (!isOn()) return;
    text.page();
    media.rewrite(current);
  };
  // Styles that arrive while the story is on screen (lazy components, CSS-in-JS, hot updates)
  const observer = new MutationObserver((records) => {
    if (records.some((r) => [...r.addedNodes].some((n) => bringsStyles(n)))) rewrite();
  });
  const onLoad = (event: Event): void => {
    if (event.target instanceof HTMLLinkElement) rewrite();
  };

  const apply = (rendering: Conditions): void => {
    const changed = JSON.stringify(rendering) !== JSON.stringify(current);
    current = rendering;
    if (changed) text.set(rendering);
    // Called before and after each render: the second time finds the styles the story brought.
    rewrite();
    if (!changed) return;
    if (isOn()) {
      observer.observe(document, { childList: true, subtree: true });
      document.addEventListener('load', onLoad, true);
    } else {
      observer.disconnect();
      document.removeEventListener('load', onLoad, true);
      media.restore();
    }
    setScheme(rendering.colorScheme);
    setSpeed(rendering.animationSpeed ?? 1);
    query.update();
  };
  return {
    apply,
    stop() {
      apply({});
      if (globalThis.matchMedia === query.matchMedia) globalThis.matchMedia = own;
    },
  };
}
