/** The manager's state module on its own: config parsing, localStorage failures, URL arg diffs. */
import { describe, expect, spyOn, test } from 'bun:test';

// oxlint-disable-next-line import/no-namespace -- 型だけ（本体は setupDom の後に import する）
import type * as StateModule from '../../src/client/manager/state';
import { mergeArgs } from '../../src/csf/urlArgs';
import { setupDom } from '../dom';

// A broken config script: the manager falls back to its defaults.
setupDom('<script type="application/json" id="soroe-config">{ not json</script>');

describe('manager state', () => {
  test('a broken config falls back to the defaults', async () => {
    const { config }: typeof StateModule = await import('../../src/client/manager/state');
    expect(config).toEqual({
      title: 'Soroe',
      dev: false,
      version: '',
      features: {},
      tags: {},
      docsMode: false,
      wsToken: undefined,
      review: false,
      reviews: {},
      serverChannel: false,
      share: undefined,
    });
  });

  test('preferences that cannot be stored are dropped quietly', async () => {
    const { store }: typeof StateModule = await import('../../src/client/manager/state');
    const setItem = spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    expect(() => {
      store.set('panelPosition', 'right');
    }).not.toThrow();
    setItem.mockRestore();
  });

  test('diffArgs keeps the args that changed, never functions', async () => {
    const { diffArgs, state }: typeof StateModule = await import('../../src/client/manager/state');
    state.initialArgs = { label: 'Hi', size: 'md' };
    state.args = { label: 'Hi', size: 'lg', onClick: { __fn: 'onClick' } };
    expect(diffArgs()).toEqual({ size: 'lg' });
  });

  test('diffArgs says what was removed, so that it stays removed', async () => {
    const { diffArgs, state }: typeof StateModule = await import('../../src/client/manager/state');
    state.initialArgs = { items: ['a', 'b'], gone: 1 };
    state.args = { items: ['a'] };
    const diff = diffArgs();
    expect(diff['items']).toHaveLength(2);
    expect(Object.keys(diff)).toEqual(['items', 'gone']);
    expect(mergeArgs(state.initialArgs, diff)).toEqual({ items: ['a'] });
  });
});
