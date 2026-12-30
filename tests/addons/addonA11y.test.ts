/** @soroe/addon-a11y: soroe checks nothing without it; with its preview loaded, axe runs with Storybook's a11y parameters. */
import { describe, expect, test } from 'bun:test';

import { a11yMode, checkA11y } from '../../src/story/run/a11y';
import { setupDom } from '../support/dom';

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

  test('context: one selector, an include, or the page without soroe’s own elements', async () => {
    document.body.innerHTML = `<div id="story"><img src="a.png"></div><div id="other"><img src="b.png"></div>
      <div id="docs-root"><img src="c.png"></div><div id="error-display"><img src="d.png"></div>
      <div id="storybook-highlights-root"><img src="e.png"></div>`;
    const found = async (a11y: Record<string, unknown>): Promise<string[]> => {
      const { violations } = await checkA11y(document.body, {
        a11y: { ...a11y, options: { runOnly: ['image-alt'] } },
      });
      return violations.flatMap((v) =>
        v.nodes.map((n) => n.html.replaceAll(/<img src="|">/gu, '')),
      );
    };
    expect(await found({})).toEqual(['a.png', 'b.png']);
    expect(await found({ context: '#other' })).toEqual(['b.png']);
    expect(await found({ context: { include: ['#story'] } })).toEqual(['a.png']);
    expect(await found({ context: { exclude: ['#story'] } })).toEqual(['b.png']);
    document.body.replaceChildren();
  }, 15_000);

  test('rules the config turns off stay off with runOnly; others keep what they were', async () => {
    document.body.innerHTML = '<img src="a.png"><p>outside of a landmark</p>';
    const ids = async (a11y: Record<string, unknown>): Promise<string[]> => {
      const { violations } = await checkA11y(document.body, { a11y });
      return violations.map((v) => v.id).filter((id) => id === 'image-alt' || id === 'region');
    };
    const only = { runOnly: { type: 'tag', values: ['wcag2a', 'best-practice'] } };
    expect(await ids({ options: only })).toEqual(['image-alt']);
    const config = (enabled: boolean) => ({ rules: [{ id: 'image-alt', enabled }] });
    expect(await ids({ options: only, config: config(false) })).toEqual([]);
    expect(await ids({ options: only, config: config(true) })).toEqual(['image-alt']);
    // Asked for by the story, it is run
    expect(await ids({ options: { ...only, rules: { region: { enabled: true } } } })).toEqual([
      'image-alt',
      'region',
    ]);
    // Not records: as if they were not there
    expect(await ids({ options: 'x', config: 1, rules: ['y'] })).toContain('image-alt');
    document.body.replaceChildren();
  }, 15_000);
});
