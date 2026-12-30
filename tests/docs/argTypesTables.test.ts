/** Docs args tables: `parameters.docs.argTypes` and `subcomponents` tabs (Storybook's `<ArgTypes>`). */
import { describe, expect, test } from 'bun:test';

import { registerDocgen } from '../../src/shared/docgen/registry';
import type { ArgTypes } from '../../src/shared/types';
import { prepareStory } from '../../src/story/run/compose';
import { storyArgTypes } from '../../src/ui/preview/argTypesTables';
import { setupDom } from '../support/dom';

setupDom();

const ARG_TYPES = {
  zeta: { name: 'zeta', description: 'z' },
  alpha: { name: 'alpha', type: { name: 'string', required: true } },
  beta: { name: 'beta' },
};
const names = (el: Element): string[] =>
  [...el.querySelectorAll('tbody tr th:first-child code')].map((c) => c.textContent);

type Table = {
  argTypes: ArgTypes;
  parameters: Record<string, unknown>;
  component: unknown;
  subcomponents: unknown;
  extractArgTypes?: (component: unknown) => ArgTypes | undefined;
};
const docsArgTypes = ({ subcomponents, extractArgTypes, ...story }: Table): HTMLElement =>
  storyArgTypes({ ...story, initialArgs: {} }, { default: { subcomponents } }, extractArgTypes);

describe('docs args tables', () => {
  test('include / exclude / sort from parameters.docs.argTypes', () => {
    const plain = docsArgTypes({
      argTypes: ARG_TYPES,
      parameters: {},
      component: undefined,
      subcomponents: undefined,
    });
    expect(names(plain)).toEqual(['zeta', 'alpha', 'beta']);
    const tuned = docsArgTypes({
      argTypes: ARG_TYPES,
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
      parameters: {},
      component: 'ui-button',
      subcomponents: undefined,
    });
    const rows = [...el.querySelectorAll('tbody tr')].map((r) => r.firstElementChild?.textContent);
    expect(rows).toEqual(['own', 'events', 'change', 'attributes', 'label', 'size']);
  });

  test('a category can have subcategories, the rows without one first', () => {
    const el = docsArgTypes({
      argTypes: {
        deep: { table: { category: 'Extras', subcategory: 'Sub' } },
        flat: { table: { category: 'Extras' } },
      },
      parameters: {},
      component: undefined,
      subcomponents: undefined,
    });
    const rows = [...el.querySelectorAll('tbody tr')].map((r) => r.firstElementChild?.textContent);
    expect(rows).toEqual(['Extras', 'flat', 'Sub', 'deep']);
  });

  test("the default is the component's, never an arg of the story; unmet `if` rows are left out", () => {
    const el = storyArgTypes(
      {
        argTypes: {
          label: {},
          size: { table: { defaultValue: { summary: "'md'" } } },
          detail: { if: { arg: 'advanced' } },
          shown: { if: { arg: 'label' } },
        },
        parameters: {},
        component: undefined,
        initialArgs: { label: 'Hello' },
      },
      { default: {} },
      undefined,
    );
    const cells = [...el.querySelectorAll('tbody tr')].map((r) =>
      [r.firstElementChild?.textContent, r.lastElementChild?.textContent].join('='),
    );
    expect(cells).toEqual(['label=-', "size='md'", 'shown=-']);
  });

  test("a subcomponent's rows come from the renderer when the docs parameter says nothing", () => {
    const el = docsArgTypes({
      argTypes: {},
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

  test('arrow keys, Home and End move between the tabs, of which one is in the tab order', () => {
    const el = docsArgTypes({
      argTypes: ARG_TYPES,
      parameters: {},
      component: 'a',
      subcomponents: { Icon: 'i', Label: 'b' },
    });
    document.body.replaceChildren(el);
    const tabs = [...el.querySelectorAll<HTMLElement>('[role="tab"]')];
    const shown = (): (string | null)[] =>
      [...el.querySelectorAll<HTMLElement>('[role="tabpanel"]')]
        .filter((panel) => panel.hidden === false)
        .map((panel) => panel.getAttribute('aria-label'));
    const press = (key: string): (string | null)[] => {
      document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      return [document.activeElement?.textContent ?? null, ...shown()];
    };
    tabs[0]?.focus();
    expect(press('ArrowLeft')).toEqual(['Label', 'Label']);
    expect(press('ArrowRight')).toEqual(['Main', 'Main']);
    expect(press('End')).toEqual(['Label', 'Label']);
    expect(press('Home')).toEqual(['Main', 'Main']);
    expect(press('a')).toEqual(['Main', 'Main']);
    expect(tabs.map((tab) => tab.tabIndex)).toEqual([0, -1, -1]);
  });

  test('the main tab falls back to the name, then to Main', () => {
    const tabsOf = (component: unknown): string | null | undefined =>
      docsArgTypes({
        argTypes: {},
        parameters: {},
        component,
        subcomponents: { Sub: {} },
      }).querySelector('[role="tab"]')?.textContent;
    expect(tabsOf({ name: 'Named', displayName: '' })).toBe('Named');
    expect(tabsOf('div')).toBe('Main');
    expect(tabsOf({})).toBe('Main');
    // ビルドしたカタログでは関数名が 1 文字になる。docgen が書いたソースの名前を出す
    const d = (): null => null;
    registerDocgen({ default: { component: d } }, [
      [{ Button: d }, 'Button', { displayName: 'Button', description: '', props: {} }, true],
    ]);
    expect(tabsOf(d)).toBe('Button');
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
