/** `<Controls>` on docs pages: an edit renders the story again, wherever it is on the page. */
import { describe, expect, spyOn, test } from 'bun:test';

import { RESET_STORY_ARGS, UPDATE_STORY_ARGS } from '../../src/coreEvents';
import type { Args } from '../../src/shared/types';
import type { CsfModule } from '../../src/story/run/compose';
import { emit } from '../../src/story/run/hub';
import { jsx } from '../../src/ui/mdx/jsx-runtime';
import { renderDocs, type DocsOptions } from '../../src/ui/preview/docs';
import { ArgTypes, Canvas, Controls, Meta } from '../../src/ui/preview/mdx/blocks';
import { cleanups, index, mdx, page, vanilla } from '../support/docsPage';
import { flush } from '../support/dom';

const log: string[] = [];
const csf = (parameters: Record<string, unknown> = {}): CsfModule => ({
  default: {
    title: 'Comp/Button',
    component: 'my-button',
    args: { label: 'Go', loud: false },
    argTypes: { size: { control: 'radio', options: ['s', 'm'] } },
    parameters,
    beforeEach: ({ args }: { args: Args }) => {
      log.push(`set up ${String(args['label'])}`);
      return () => log.push(`undo ${String(args['label'])}`);
    },
    render: (args: Args) => {
      if (args['label'] === 'boom') throw new Error('no render');
      return `<b>${String(args['label'])}${args['loud'] === true ? '!' : ''}${String(args['size'] ?? '')}</b>`;
    },
  },
  Primary: {},
  Small: { args: { label: 'S' } },
});

async function docs(mod: CsfModule, more: Partial<DocsOptions> = {}): Promise<HTMLElement> {
  const container = document.createElement('div');
  document.body.append(container);
  const importPath = './Button.stories.ts';
  cleanups.push(
    await renderDocs({
      mod,
      entry: { ...page, id: 'comp-button--docs', title: 'Comp/Button', importPath },
      index,
      preview: {},
      renderer: vanilla,
      globals: {},
      container,
      withActions: (_p, args) => args,
      onNavigate: () => undefined,
      ...more,
    }),
  );
  return container;
}

const find = (el: Element, sel: string): HTMLElement => {
  const found = el.querySelector<HTMLElement>(sel);
  if (found === null) throw new Error(`not found: ${sel}`);
  return found;
};
const input = (el: Element, name: string): HTMLInputElement => {
  const found = find(el, `[data-arg="${name}"] input`);
  if (!(found instanceof HTMLInputElement)) throw new Error(`no input: ${name}`);
  return found;
};
const type = (el: HTMLInputElement, value: string): void => {
  el.focus();
  el.value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
};
const shown = (el: Element): string[] =>
  [...el.querySelectorAll('.soroe-docs-mount')].map((m) => m.textContent);

/** Stories render one after another, so how long an edit takes depends on the machine: check until it holds. */
async function rendered(check: () => void, deadline = Date.now() + 3000): Promise<void> {
  await flush();
  try {
    check();
  } catch (error) {
    if (Date.now() > deadline) throw error;
    await rendered(check, deadline);
  }
}

describe('the autodocs page', () => {
  test('edits the primary story, and resets it', async () => {
    log.length = 0;
    const el = await docs(csf());
    expect(shown(el)).toEqual(['Go', 'S']);
    const label = input(el, 'label');
    type(label, 'A');
    type(label, 'AB');
    await rendered(() => {
      expect(shown(el)).toEqual(['AB', 'S']);
    });
    // Both edits in one render, with the story's hooks around it
    expect(log).toEqual(['set up Go', 'set up S', 'undo Go', 'set up AB']);
    // The input keeps the focus; the row is marked
    expect(document.activeElement).toBe(label);
    expect(find(el, '[data-arg="label"]').className).toBe('is-changed');
    expect(find(el, '.soroe-docs-source code').textContent).toContain('AB');

    find(el, '[data-arg="label"] .soroe-col-reset button').click();
    await rendered(() => {
      expect(shown(el)).toEqual(['Go', 'S']);
    });
    expect(input(el, 'label').value).toBe('Go');

    input(el, 'loud').click();
    await rendered(() => {
      expect(shown(el)[0]).toBe('Go!');
    });
    expect(find(el, '[data-arg="loud"]').textContent).toContain('True');
    find(el, 'thead button').click();
    await rendered(() => {
      expect(shown(el)[0]).toBe('Go');
    });
  });

  test('runs the JavaScript written for a function, and goes back', async () => {
    const mod = csf();
    const meta = mod['default'] as Record<string, unknown>;
    meta['args'] = { label: 'Go', say: () => 'mine' };
    meta['argTypes'] = { say: { control: 'function' } };
    meta['render'] = (args: Args) => `<b>${String((args['say'] as () => unknown)())}</b>`;
    const el = await docs(mod);
    expect(shown(el)[0]).toBe('mine');
    find(el, '[data-arg="say"] button').click();
    const field = find(el, '[data-arg="say"] textarea') as HTMLTextAreaElement;
    field.value = "() => 'written'";
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.dispatchEvent(new Event('blur'));
    await rendered(() => {
      expect(shown(el)[0]).toBe('written');
    });
    find(el, '[data-arg="say"] .soroe-col-reset button').click();
    await rendered(() => {
      expect(shown(el)[0]).toBe('mine');
    });
    expect(el.querySelector('[data-arg="say"] textarea')).toBeNull();
  });

  test('a render that fails shows its error until the next one', async () => {
    const el = await docs(csf());
    type(input(el, 'label'), 'boom');
    await rendered(() => {
      expect(shown(el)[0]).toContain('no render');
    });
    type(input(el, 'label'), 'ok');
    await rendered(() => {
      expect(shown(el)[0]).toBe('ok');
    });
  });

  test('updateArgs / resetArgs of a story (useArgs) work on the page too', async () => {
    const el = await docs(csf());
    emit(UPDATE_STORY_ARGS, {
      storyId: 'comp-button--small',
      updatedArgs: { label: 'X', size: 'm' },
    });
    await rendered(() => {
      expect(shown(el)).toEqual(['Go', 'Xm']);
    });
    emit(RESET_STORY_ARGS, { storyId: 'comp-button--small', argNames: ['label'] });
    await rendered(() => {
      expect(shown(el)).toEqual(['Go', 'Sm']);
    });
    emit(RESET_STORY_ARGS, { storyId: 'comp-button--small' });
    emit(UPDATE_STORY_ARGS, undefined);
    emit(RESET_STORY_ARGS, undefined);
    await rendered(() => {
      expect(shown(el)).toEqual(['Go', 'S']);
    });
  });

  test('edits survive rendering the page again, and nothing renders once it is gone', async () => {
    const edits = new Map<string, Args>();
    const el = await docs(csf(), { edits });
    type(input(el, 'label'), 'kept');
    cleanups.pop()?.();
    log.length = 0;
    await flush();
    expect(log).toEqual([]);
    const again = await docs(csf(), { edits });
    expect(shown(again)[0]).toBe('kept');
    expect(input(again, 'label').value).toBe('kept');
    expect(find(again, '[data-arg="label"]').className).toBe('is-changed');
  });

  test('code that cannot be made does not stop the page', async () => {
    const errors = spyOn(console, 'error').mockImplementation(() => undefined);
    const renderer = {
      ...vanilla,
      sourceSnippet: (): string => {
        throw new Error('no snippet');
      },
    };
    const el = await docs(csf(), { renderer });
    expect(shown(el)).toEqual(['Go', 'S']);
    expect(errors).toHaveBeenCalled();
    errors.mockRestore();
  });

  test('parameters.docs.controls picks and sorts the rows; none left is said so', async () => {
    const rows = (el: Element): (string | undefined)[] =>
      [...el.querySelectorAll<HTMLElement>('tr[data-arg]')].map((r) => r.dataset['arg']);
    const parameters = (controls: object): object => ({ docs: { controls } });
    expect(rows(await docs(csf({ ...parameters({ exclude: ['loud'], sort: 'alpha' }) })))).toEqual([
      'label',
      'size',
    ]);
    const none = await docs(csf({ ...parameters({ include: [] }) }));
    expect(find(none, '.soroe-args-empty').textContent).toContain('No inputs');
  });
});

describe('MDX pages', () => {
  test('every rendering of the story follows; ArgTypes stays read-only', async () => {
    const mod = csf();
    const el = await mdx(
      () => [
        jsx(Meta, { of: mod }),
        jsx(Canvas, { of: mod['Primary'] }),
        jsx(Canvas, { of: mod['Primary'] }),
        jsx(Canvas, { of: mod['Small'] }),
        jsx(Controls, {}),
        jsx(Controls, { of: mod['Primary'], include: ['size'] }),
        jsx(ArgTypes, { of: mod['Primary'], include: ['label'] }),
      ],
      { mod },
    );
    const [first, second] = [...el.querySelectorAll('.soroe-args-controls')];
    if (first === undefined || second === undefined) throw new Error('no tables');
    type(input(first, 'label'), 'both');
    await rendered(() => {
      expect(shown(el)).toEqual(['both', 'both', 'S']);
    });
    // Radio groups of the two tables are apart, and follow each other
    const radio = (table: Element): HTMLInputElement[] => [
      ...table.querySelectorAll<HTMLInputElement>('[data-arg="size"] input'),
    ];
    expect(radio(first)[0]?.name).not.toBe(radio(second)[0]?.name);
    radio(second)[1]?.click();
    await rendered(() => {
      expect(shown(el)).toEqual(['bothm', 'bothm', 'S']);
    });
    expect(second.querySelectorAll('tr[data-arg]')).toHaveLength(1);
    const table = find(el, '.soroe-args-table');
    expect(table.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(table.querySelector('input')).toBeNull();
  });
});
