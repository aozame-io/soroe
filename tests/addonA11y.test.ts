/** @soroe/addon-a11y: soroe checks nothing without it; with its preview loaded, axe runs with Storybook's a11y parameters. */
import { describe, expect, test } from 'bun:test';

import { a11yMode, checkA11y } from '../src/client/preview/a11y';
import { setupDom } from './dom';

setupDom();

describe('without the addon', () => {
  test('stories are not checked', async () => {
    expect(a11yMode({ a11y: { test: 'error' } })).toBe('off');
    const el = document.createElement('div');
    el.innerHTML = '<img src="x.png">';
    expect(await checkA11y(el, {})).toEqual({ violations: [], passes: [], incomplete: [] });
  });
});

describe('with the addon', () => {
  test('its preview registers the axe runner', async () => {
    await import('@soroe/addon-a11y/preview');
    expect(a11yMode({})).toBe('todo');
    expect(a11yMode({ a11y: { test: 'error' } })).toBe('error');
    expect(a11yMode({ a11y: { test: 'error', disable: true } })).toBe('off');
  });

  test('reports axe violations and honours rule switches', async () => {
    const el = document.createElement('div');
    el.innerHTML = '<img src="x.png">';
    document.body.append(el);
    const [{ violations: first, passes }, { violations: second }] = await Promise.all([
      checkA11y(el, {}),
      checkA11y(el, { a11y: { rules: { 'image-alt': { enabled: false }, junk: 1 } } }),
    ]);
    expect(first.map((v) => v.id)).toContain('image-alt');
    expect(first.find((v) => v.id === 'image-alt')?.nodes[0]?.html).toContain('<img');
    // The page has nothing hidden from screen readers: a rule that passed, with its elements
    const passed = passes.find((r) => r.id === 'aria-hidden-body');
    expect(passed).toMatchObject({ impact: '', nodes: [{ target: 'body' }] });
    expect(second.map((v) => v.id)).not.toContain('image-alt');
    el.remove();
  }, 15_000);

  test("Storybook's config, options (runOnly) and context, outside soroe's own elements", async () => {
    const el = document.createElement('div');
    el.innerHTML = '<img src="x.png"><div id="skip"><img src="y.png"></div>';
    document.body.append(el);
    const ids = async (a11y: Record<string, unknown>): Promise<string[]> => {
      const { violations } = await checkA11y(el, { a11y });
      return violations.map((v) => v.id);
    };
    // Only the WCAG tags: the best-practice `region` rule is not run (and is off anyway, as in Storybook)
    expect(await ids({ options: { runOnly: { type: 'tag', values: ['wcag2a'] } } })).toEqual([
      'image-alt',
    ]);
    expect(await ids({ config: { rules: [{ id: 'image-alt', enabled: false }] } })).not.toContain(
      'image-alt',
    );
    const { violations: nodes } = await checkA11y(el, {
      a11y: { context: { exclude: ['#skip'] } },
    });
    expect(nodes.find((v) => v.id === 'image-alt')?.nodes.map((n) => n.html)).toEqual([
      '<img src="x.png">',
    ]);
    el.remove();
  }, 15_000);
});
