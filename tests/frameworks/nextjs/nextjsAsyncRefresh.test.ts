/** A saved async (server) component shows on the dev server: its wrapper follows Fast Refresh. */
import { afterAll, expect, test } from 'bun:test';

import { flush, setupDom } from '../../support/dom';

setupDom('<div id="root"></div>');

const HOOK = '__REACT_DEVTOOLS_GLOBAL_HOOK__';
afterAll(async () => {
  await Bun.sleep(50);
  Reflect.deleteProperty(globalThis, HOOK);
  Reflect.deleteProperty(globalThis, Symbol.for('soroe.latestComponent'));
});

test('should draw the newest version of an async component after a Fast Refresh update', async () => {
  // What react-refresh's injectIntoGlobalHook leaves on the hook (simplified)
  const renderers: Record<string, unknown>[] = [];
  Reflect.set(globalThis, HOOK, {
    inject(renderer: Record<string, unknown>) {
      renderers.push(renderer);
      return renderers.length;
    },
    onCommitFiberRoot: () => undefined,
    supportsFiber: true,
    onCommitFiberUnmount: () => undefined,
  });
  const { createElement, Suspense, act } = await import('react');
  const { createRoot } = await import('react-dom/client');
  const { jsx } = await import('../../../src/compile/frameworks/nextjs/jsxRuntime');
  Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);

  const Old = async ({ name }: { name: string }) => {
    await Promise.resolve();
    return `old ${name}`;
  };
  const New = async ({ name }: { name: string }) => {
    await Promise.resolve();
    return `new ${name}`;
  };
  const place = document.querySelector('#root') ?? document.body;
  const root = createRoot(place);
  await act(async () => {
    root.render(createElement(Suspense, null, jsx(Old, { name: 'a' })));
    await flush();
  });
  expect(place.textContent).toBe('old a');

  // The bridge is the renderer that the wrapper registered (React's own came first or after)
  const bridge = renderers.find(
    (r) => typeof r['setRefreshHandler'] === 'function' && !('version' in r),
  );
  const call = (name: string, ...args: unknown[]): unknown =>
    Reflect.apply(bridge?.[name] as (...a: unknown[]) => unknown, undefined, args);
  await act(async () => {
    call('setRefreshHandler', (type: unknown) => (type === Old ? { current: New } : undefined));
    call('scheduleRefresh', {}, {});
    await flush();
  });
  expect(place.textContent).toBe('new a');
  await act(async () => {
    root.unmount();
    await flush();
  });
  Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
});
