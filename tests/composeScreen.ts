/**
 * @soroe/addon-compose in the canvas (happy-dom), with a real renderer: the same promises for each
 * of them (addonComposeReact.test.ts, addonComposePreact.test.ts, addonComposeHono.test.ts).
 */
import { expect, test } from 'bun:test';

import type { ScreenNode } from '../packages/addon-compose/src/tree';
import { E, screenKit, type Tools } from './composeScreenKit';
import { flush } from './dom';

export function screenCases(name: string, tools: Tools): void {
  const { KEY, log, posted, mocked, root, node, drawn, draft, part, select } = screenKit(
    name,
    tools,
  );

  test(`${name}: the file is drawn with its layouts, and each story as its story file says`, () => {
    expect(root().querySelector('h1')?.textContent).toBe('Hello');
    const row = node('root.1').firstElementChild;
    expect(row?.getAttribute('style')).toContain('gap: 4px');
    expect([...root().querySelectorAll('.decorated > .tag')].map((el) => el.textContent)).toEqual([
      'New',
      'Sale',
      'New',
    ]);
    // What a loader of the story gave, and its `beforeEach`
    expect(node('root.2').textContent).toBe('from the loader');
    expect(log).toEqual(['before Mocked']);
    expect(mocked).toEqual(['stock handler', 'user handler']);
    // The wrappers take no room of their own
    expect(node('root.1.0').style.display).toBe('contents');
  });

  test(`${name}: the panel is told what is there, and what can be added`, () => {
    const told = drawn();
    expect(told).toMatchObject({ key: KEY, title: 'Pages/Home', editing: false });
    expect(told.root).toEqual(told.saved);
    expect(Object.keys(told.parts).toSorted()).toEqual(['tag--loaded', 'tag--mocked', 'tag--new']);
    expect(told.parts['tag--new']).toEqual({
      name: 'Tag',
      fields: [{ name: 'text', kind: 'text' }],
      values: { text: 'New' },
      holds: false,
      customRender: false,
    });
    expect(told.parts['tag--loaded']?.customRender).toBe(true);
    // No screens, no tests, nothing that the sidebar hides
    expect(told.palette.map(({ id }) => id)).toEqual([
      'tag--new',
      'tag--loaded',
      'tag--mocked',
      'card--plain',
    ]);
    expect(told.code).toContain('<Tag text="Sale" />');
    expect(told.code).toContain('{/* The story Parts/Tag: Loaded */}');
  });

  test(`${name}: a draft of the panel is drawn instead; a part that holds parts gets them as children`, async () => {
    const tree: ScreenNode = {
      id: 'root',
      part: { layout: 'column' },
      props: {},
      children: [
        part('c1', 'card--plain', {
          props: { title: 'Box' },
          children: [part('t1', 'tag--new'), part('t2', 'tag--new', { props: { text: 'Two' } })],
        }),
        part('c2', 'card--plain'),
        part('gone', 'nope--one'),
      ],
    };
    await draft(tree, { editing: false });
    expect(node('c1').querySelector('button')?.textContent).toBe('Box 0');
    expect([...node('c1').querySelectorAll('.tag')].map((el) => el.textContent)).toEqual([
      'New',
      'Two',
    ]);
    expect(node('c2').textContent).toBe('Card 0');
    expect(node('gone').textContent).toBe('There is no story "nope--one"');
    expect(drawn().parts['card--plain']?.holds).toBe(true);
    expect(drawn().code).toContain('<Card title="Box">\n    <Tag text="New" />');
    expect(drawn().editing).toBe(false);
    // The parts of the story before are undone
    expect(log).toEqual(['before Mocked', 'after Mocked']);

    node('c1').querySelector('button')?.click();
    await flush();
    expect(node('c1').querySelector('button')?.textContent).toBe('Box 1');
    const more = {
      ...tree,
      children: [part('t0', 'tag--new', { props: { text: 'Top' } }), ...tree.children],
    };
    await draft(more);
    // The card kept its count while a part came in before it
    expect(node('c1').querySelector('button')?.textContent).toBe('Box 1');
    expect(node('t0').textContent).toBe('Top');
    // An empty one shows where to drop, while the screen is edited
    expect(node('c2').textContent).toBe('Card 0Drop a component here');
    expect(drawn().editing).toBe(true);
  });

  test(`${name}: while the screen is edited, a click picks a part instead of pressing it`, async () => {
    const tree: ScreenNode = {
      id: 'root',
      part: { layout: 'column' },
      props: {},
      children: [
        part('c1', 'card--plain', { children: [part('t1', 'tag--new')] }),
        { id: 'r', part: { layout: 'row' }, props: {}, children: [] },
      ],
    };
    await draft(tree, { selected: 'c1' });
    expect(document.querySelectorAll('body > [aria-hidden="true"]')).toHaveLength(2);
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    node('t1').querySelector('.tag')?.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(posted.at(-1)).toEqual([E('select'), ['t1']]);
    node('c1').querySelector('button')?.click();
    await flush();
    // Still the count of the test before: the button was not pressed
    expect(node('c1').querySelector('button')?.textContent).toBe('Card 1');
    expect(posted.at(-1)).toEqual([E('select'), ['c1']]);
    root().click();
    expect(posted.at(-1)).toEqual([E('select'), ['root']]);
    const sent = new Event('submit', { bubbles: true, cancelable: true });
    root().dispatchEvent(sent);
    expect(sent.defaultPrevented).toBe(true);

    // The same tree with another selection: nothing is drawn again
    const { dispatch } = await import('../src/client/preview/hub');
    const before = posted.length;
    dispatch(E('draft'), [JSON.stringify({ key: KEY, root: tree, selected: 't1', editing: true })]);
    await flush(60);
    expect(posted).toHaveLength(before);
  });

  test(`${name}: a part is dragged from the panel or within the screen, and dropped into what holds parts`, async () => {
    const data = (drag: unknown) => ({
      types: ['application/x-soroe-part'],
      getData: () => JSON.stringify(drag),
      setData: (): void => undefined,
    });
    const fire = (type: string, target: Element, dataTransfer: unknown): DragEvent => {
      const event = new DragEvent(type, { bubbles: true, cancelable: true });
      Object.defineProperty(event, 'dataTransfer', { value: dataTransfer });
      target.dispatchEvent(event);
      return event;
    };
    const tag = node('t1').querySelector('.tag') ?? root();
    // Over a tag: its card holds parts
    expect(fire('dragover', tag, data({ part: { layout: 'text' } })).defaultPrevented).toBe(true);
    fire('drop', tag, data({ part: { layout: 'text' } }));
    expect(posted.at(-1)).toEqual([
      E('drop'),
      [{ drag: { part: { layout: 'text' } }, place: { parent: 'c1', index: 1 } }],
    ]);
    fire('drop', node('r').firstElementChild ?? root(), data({ node: 't1' }));
    expect(posted.at(-1)).toEqual([
      E('drop'),
      [{ drag: { node: 't1' }, place: { parent: 'r', index: 0 } }],
    ]);
    fire('drop', document.body, data({ node: 't1' }));
    expect(posted.at(-1)).toEqual([
      E('drop'),
      [{ drag: { node: 't1' }, place: { parent: 'root', index: 2 } }],
    ]);

    // A file or a text dragged over the page is none of ours
    const before = posted.length;
    const other = { types: ['Files'], getData: () => '' };
    expect(fire('dragover', tag, other).defaultPrevented).toBe(false);
    fire('drop', tag, other);
    fire('drop', tag, { types: ['application/x-soroe-part'], getData: () => 'no json' });
    fire('dragleave', tag, other);
    fire('dragend', tag, other);
    expect(posted).toHaveLength(before);

    // A part of the screen says which one it is; the screen itself does not move
    let said = '';
    const start = { setData: (_type: string, text: string) => (said = text) };
    fire('dragstart', tag, start);
    expect(said).toBe('{"node":"t1"}');
    said = '';
    fire('dragstart', root(), start);
    expect(said).toBe('');
    await flush(40);
    expect(node('t1').querySelector('.tag')?.closest('[draggable]')).not.toBeNull();
  });

  test(`${name}: the panel can ask again; another story ends the editing`, async () => {
    const { dispatch } = await import('../src/client/preview/hub');
    const before = posted.length;
    dispatch(E('ask'), []);
    expect(posted.slice(before).map(([event]) => event)).toEqual([E('drawn')]);
    await select('other--screen');
    await flush();
    expect(root().textContent).toBe('other');
    expect(document.querySelectorAll('body > [aria-hidden="true"]')).toHaveLength(0);
    expect(root().querySelector('[draggable]')).toBeNull();
    const quiet = posted.length;
    dispatch(E('ask'), []);
    dispatch(E('draft'), [
      JSON.stringify({ key: KEY, root: drawn().saved, selected: 'root', editing: false }),
    ]);
    await flush(40);
    expect(posted).toHaveLength(quiet);
    // Back on the screen, the draft from before is there
    await select('home--screen');
    await flush();
    expect(root().querySelector('h1')?.textContent).toBe('Hello');
  });
}
