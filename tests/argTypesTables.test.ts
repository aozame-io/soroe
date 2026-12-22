/** Docs args tables: `parameters.docs.argTypes` and `subcomponents` tabs (Storybook's `<ArgTypes>`). */
import { describe, expect, test } from 'bun:test';

import { docsArgTypes, storyArgTypes } from '../src/client/preview/argTypesTables';
import { prepareStory } from '../src/compose';
import { setupDom } from './dom';

setupDom();

const ARG_TYPES = {
  zeta: { name: 'zeta', description: 'z' },
  alpha: { name: 'alpha', type: { name: 'string', required: true } },
  beta: { name: 'beta' },
};
const names = (el: Element): string[] =>
  [...el.querySelectorAll('tbody tr td:first-child code')].map((c) => c.textContent);

describe('docs args tables', () => {
  test('include / exclude / sort from parameters.docs.argTypes', () => {
    const plain = docsArgTypes({
      argTypes: ARG_TYPES,
      args: {},
      parameters: {},
      component: undefined,
      subcomponents: undefined,
    });
    expect(names(plain)).toEqual(['zeta', 'alpha', 'beta']);
    const tuned = docsArgTypes({
      argTypes: ARG_TYPES,
      args: {},
      parameters: {
        docs: { argTypes: { exclude: /^z/u, sort: 'alpha', include: ['alpha', 'beta', 'zeta'] } },
      },
      component: undefined,
      subcomponents: undefined,
    });
    expect(names(tuned)).toEqual(['alpha', 'beta']);
  });

  test('rows are grouped by category, the ones without first, under their `name`', () => {
    const el = docsArgTypes({
      argTypes: {
        'change-event': { name: 'change', table: { category: 'events' } },
        label: { name: 'label', table: { category: 'attributes' } },
        own: {},
        size: { name: 'size', table: { category: 'attributes' } },
      },
      args: {},
      parameters: {},
      component: 'ui-button',
      subcomponents: undefined,
    });
    const rows = [...el.querySelectorAll('tbody tr')].map((r) => r.firstElementChild?.textContent);
    expect(rows).toEqual(['own', 'events', 'change', 'attributes', 'label', 'size']);
  });

  test("a subcomponent's rows come from the renderer when the docs parameter says nothing", () => {
    const el = docsArgTypes({
      argTypes: {},
      args: {},
      parameters: {},
      component: 'ui-list',
      subcomponents: { Item: 'ui-item' },
      extractArgTypes: (c) => (c === 'ui-item' ? { value: { name: 'value' } } : undefined),
    });
    expect([...el.querySelectorAll('[role="tab"]')].map((t) => t.textContent)).toEqual([
      'ui-list',
      'Item',
    ]);
    expect(names(el)).toEqual(['value']);
  });

  test('subcomponents get a tab each; rows come from docs.extractArgTypes', () => {
    function ButtonGroup(): null {
      return null;
    }
    const Icon = { displayName: 'Icon' };
    const el = docsArgTypes({
      argTypes: ARG_TYPES,
      args: {},
      parameters: {
        docs: {
          extractArgTypes: (c: unknown) => (c === Icon ? { size: { name: 'size' } } : undefined),
        },
      },
      component: ButtonGroup,
      subcomponents: { Icon, Label: {} },
    });
    const tabs = [...el.querySelectorAll('[role="tab"]')];
    expect(tabs.map((t) => t.textContent)).toEqual(['ButtonGroup', 'Icon', 'Label']);
    const panels = [...el.querySelectorAll<HTMLElement>('[role="tabpanel"]')];
    expect(panels.map((p) => p.hidden)).toEqual([false, true, true]);
    (tabs[1] as HTMLElement).click();
    expect(panels.map((p) => p.hidden)).toEqual([true, false, true]);
    expect(tabs.map((t) => t.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false']);
    expect(names(panels[1] as HTMLElement)).toEqual(['size']);
    expect(panels[2]?.textContent).toBe('No inputs found for this component.');
  });

  test('the main tab falls back to the name, then to Main', () => {
    const tabsOf = (component: unknown): string | null | undefined =>
      docsArgTypes({
        argTypes: {},
        args: {},
        parameters: {},
        component,
        subcomponents: { Sub: {} },
      }).querySelector('[role="tab"]')?.textContent;
    expect(tabsOf({ name: 'Named', displayName: '' })).toBe('Named');
    expect(tabsOf('div')).toBe('Main');
    expect(tabsOf({})).toBe('Main');
  });

  test('a story of a CSF module reads subcomponents from its meta', () => {
    const meta = {
      title: 'Group',
      subcomponents: { Item: {} },
      argTypes: { gap: { name: 'gap' } },
    };
    const mod = { default: meta, Basic: {} };
    const prepared = prepareStory('Basic', mod.Basic, meta);
    const el = storyArgTypes(prepared, mod);
    expect([...el.querySelectorAll('[role="tab"]')].map((t) => t.textContent)).toEqual([
      'Main',
      'Item',
    ]);
    expect(storyArgTypes(prepared, { Basic: {} }).querySelector('[role="tab"]')).toBeNull();
  });
});
