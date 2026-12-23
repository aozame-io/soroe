/** The export addon in the manager of a dev server: there is no built catalog to hand out (happy-dom). */
import { expect, test } from 'bun:test';

import type { ManagerContext } from '../../../src/client/manager/registry';
import type { API } from '../../../src/manager';
import { flush, setupDom, urlOf } from '../../dom';

setupDom(
  '<div id="app"></div><script type="application/json" id="soroe-config">{"title":"Acme","dev":true}</script>',
);

test('pictures and PDF are offered, the catalog is not, and no list of files is asked for', async () => {
  const asked: string[] = [];
  const fn = async (input: string | URL | Request): Promise<Response> => {
    asked.push(urlOf(input));
    return Response.json(['index.html']);
  };
  globalThis.fetch = Object.assign(fn, { preconnect: () => undefined });
  HTMLCanvasElement.prototype.toDataURL = () => 'data:image/webp;base64,AAAA';
  const { visibleTools } = await import('../../../src/client/manager/registry');
  const { loadAddons } = await import('../../../src/client/manager/storybookApi');
  await import('../../../src/addons/export/manager');
  loadAddons({ on: () => undefined } as unknown as API);
  await flush();
  const ctx = { storyId: 'a--b', viewMode: 'story', parameters: {} } as unknown as ManagerContext;
  const button = visibleTools(ctx, 'start')
    .find(({ id }) => id === 'soroe/export/tool')
    ?.render(ctx);
  if (!(button instanceof HTMLElement)) throw new Error('no tool');
  document.body.append(button);
  button.click();
  const groups = [...document.querySelectorAll('[role="listbox"] [role="group"]')].map((el) =>
    el.getAttribute('aria-label'),
  );
  expect(groups).toEqual(['Component', 'Whole page']);
  expect(asked).toEqual([]);
});
