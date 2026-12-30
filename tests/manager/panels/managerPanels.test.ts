/** What stays and what goes when the addons panel is drawn again (src/ui/manager/panels/panel.ts). */
import { beforeAll, expect, test } from 'bun:test';

import { addPanel } from '../../../src/ui/manager/registry';
import { deliver, flush, setupDom } from '../../support/dom';
import {
  $,
  $$,
  bootManager,
  entry,
  managerConfigScript,
  type Boot,
} from '../../support/managerBoot';

setupDom(managerConfigScript({ features: { a11y: true } }));

const ONE = 'button--one';
let booted: Boot;
let own: Node | string | undefined;
let broken = false;

const send = async (data: Record<string, unknown>): Promise<void> => {
  deliver(data, booted.preview.win);
  await flush();
};
const action = (name: string): Promise<void> =>
  send({ type: 'action', id: ONE, name, args: [], time: Date.now() });
const openPanel = async (id: string): Promise<void> => {
  $(`[data-panel="${id}"][role="tab"]`).click();
  await flush();
};
const body = (): HTMLElement => $('.soroe-panel-body');

beforeAll(async () => {
  booted = await bootManager({
    url: `/?path=/story/${ONE}`,
    entries: [entry('Button', 'One'), entry('Button', 'Two')],
    register: () =>
      addPanel({
        id: 'test/own',
        title: 'Own',
        render: () => {
          if (broken) throw new Error('broken panel');
          return own;
        },
      }),
  });
});

test('a button keeps the focus while new calls come in', async () => {
  await openPanel('actions');
  await action('onClick');
  const clear = $('.soroe-panel-body button');
  clear.focus();
  await action('onInput');
  expect($$('.soroe-panel-list [role="tree"]').map((el) => el.getAttribute('aria-label'))).toEqual([
    'onInput',
    'onClick',
  ]);
  expect(document.activeElement).toBe(clear);
});

test('an addon’s node takes the place of what Soroe drew, stays, and goes again', async () => {
  const node = document.createElement('p');
  own = node;
  await openPanel('test/own');
  expect([...body().childNodes]).toEqual([node]);
  await action('onClick');
  expect(node.parentNode).toBe(body());
  own = 'only text';
  await action('onKeyDown');
  expect(body().innerHTML).toBe('only text');
  await openPanel('actions');
  expect(node.isConnected).toBe(false);
  expect(body().textContent).not.toContain('only text');
  expect($$('.soroe-panel-list > li')).toHaveLength(4);
});

test('a panel that throws shows why, and works again when it is mended', async () => {
  broken = true;
  await openPanel('test/own');
  expect(body().textContent).toBe('Error: broken panel');
  broken = false;
  await action('onClick');
  expect(body().textContent).toBe('only text');
});

test('unfolded passes stay so until another story is opened', async () => {
  const pass = { id: 'label', impact: '', help: 'h', helpUrl: 'u', nodes: [] };
  const results = (id: string): Promise<void> =>
    send({ type: 'a11yResults', id, mode: 'todo', violations: [], passes: [pass], incomplete: [] });
  const details = (): HTMLDetailsElement => $('.soroe-panel-body details') as HTMLDetailsElement;
  await openPanel('a11y');
  await results(ONE);
  $$('.soroe-panel-body [role="tab"]')[1]?.click();
  await flush();
  details().open = true;
  await results(ONE);
  expect(details().open).toBe(true);
  booted.api.selectStory('button--two');
  await results('button--two');
  expect(details().open).toBe(false);
});
