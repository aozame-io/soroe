/** Storybook's simulatePageLoad: the scripts of an HTML-string story run, then DOMContentLoaded. */
import { describe, expect, test } from 'bun:test';

import { simulateDOMContentLoaded, simulatePageLoad } from '../../src/previewApi';
import { render } from '../../src/story/renderers/vanilla';
import { flush, setupDom } from '../support/dom';

// Scripts run in happy-dom's window (its JavaScript evaluation is off by default)
setupDom('', { enableJavaScriptEvaluation: true });

type Ran = { ran?: string[] };
const ran = (): string[] => {
  const w = globalThis.window as unknown as Ran;
  w.ran ??= [];
  return w.ran;
};

describe('simulatePageLoad', () => {
  test('runs inline scripts in order, skips other types, then fires DOMContentLoaded', async () => {
    const events: string[] = [];
    document.addEventListener(
      'DOMContentLoaded',
      () => {
        events.push('loaded');
      },
      { once: true },
    );
    const el = document.createElement('div');
    el.innerHTML = [
      '<script>window.ran.push("first")</script>',
      '<script type="text/template">window.ran.push("never")</script>',
      '<script type="text/javascript">window.ran.push("second")</script>',
      '<p>text</p>',
    ].join('');
    ran().length = 0;
    simulatePageLoad(el);
    await flush();
    expect(ran()).toEqual(['first', 'second']);
    expect(events).toEqual(['loaded']);
    // The originals are gone; the copies that ran live in #scripts-root
    expect(el.querySelectorAll('script')).toHaveLength(1);
    expect(document.querySelectorAll('#scripts-root script')).toHaveLength(2);

    // The next story starts with an empty #scripts-root
    simulatePageLoad(document.createElement('div'));
    expect(document.querySelectorAll('#scripts-root script')).toHaveLength(0);
  });

  test('a script with src is copied with its src, then the next one runs', async () => {
    const el = document.createElement('div');
    el.innerHTML = '<script src="data:text/javascript,1"></script><script type="module"></script>';
    simulatePageLoad(el);
    await flush();
    const copies = document.querySelectorAll<HTMLScriptElement>('#scripts-root script');
    expect([...copies].map((c) => [c.src, c.type])).toEqual([
      ['data:text/javascript,1', 'text/javascript'],
      ['', 'module'],
    ]);
  });

  test('DOMContentLoaded alone, and the HTML renderer runs story scripts', async () => {
    let fired = 0;
    document.addEventListener(
      'DOMContentLoaded',
      () => {
        fired += 1;
      },
      { once: true },
    );
    simulateDOMContentLoaded();
    expect(fired).toBe(1);

    ran().length = 0;
    const el = document.createElement('div');
    document.body.append(el);
    await render(() => '<b>story</b><script>window.ran.push("story")</script>', el, {} as never);
    await flush();
    expect(el.querySelector('b')?.textContent).toBe('story');
    expect(ran()).toEqual(['story']);
  });
});
