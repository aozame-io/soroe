/** The browser zoom of the devtools addon: the preview's page gets narrower, a device keeps its size. */
import { expect, test } from 'bun:test';

import { flush, setupDom } from '../../support/dom';
import { $, bootManager, entry, managerConfigScript } from '../../support/managerBoot';

setupDom(managerConfigScript());

test('the page gets narrower in CSS pixels, and is drawn that much larger', async () => {
  const { api } = await bootManager({
    url: '/?path=/story/button--primary',
    entries: [entry('Button', 'Primary')],
  });
  const show = async (globals: Record<string, unknown>): Promise<string[]> => {
    api.updateGlobals(globals);
    await flush();
    const { width, height, transform } = $('.soroe-iframe').style;
    return [width, height, transform];
  };
  expect(await show({ rendering: { browserZoom: 2 } })).toEqual(['50%', '50%', 'scale(2)']);
  const viewport = { value: '600-900', isRotated: false };
  expect(await show({ viewport, rendering: { browserZoom: 1.5 } })).toEqual([
    '400px',
    '600px',
    'scale(1.5)',
  ]);
  expect(await show({ rendering: { textZoom: 2 } })).toEqual(['600px', '900px', '']);
});
