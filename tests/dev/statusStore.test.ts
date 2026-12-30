/** The shared status store (Storybook's `experimental_getStatusStore`), without any UI. */
import { describe, expect, test } from 'bun:test';

import { toStatuses } from '../../src/shared/status/statusModel';
import {
  createSharedStatuses,
  createStatusStore,
  mostCriticalStatus,
  statusValueShortName,
  toStatusValue,
  type Status,
} from '../../src/shared/status/statusStore';

const status = (storyId: string, typeId: string, value: Status['value']): Status => ({
  storyId,
  typeId,
  value,
  title: value,
  description: '',
});

describe('status store', () => {
  test('per type id: set, read all, unset only its own statuses', () => {
    const { getStatusStoreByTypeId, fullStatusStore } = createStatusStore(createSharedStatuses());
    const tests = getStatusStoreByTypeId('acme/tests');
    const lint = getStatusStoreByTypeId('acme/lint');
    const changes: [number, number][] = [];
    const stop = tests.onAllStatusChange((now, before) => {
      changes.push([Object.keys(now).length, Object.keys(before).length]);
    });
    tests.set([status('a--b', 'acme/tests', 'status-value:error')]);
    lint.set([
      status('a--b', 'acme/lint', 'status-value:warning'),
      status('a--c', 'acme/lint', 'status-value:success'),
    ]);
    expect(Object.keys(fullStatusStore.getAll()['a--b'] ?? {})).toEqual([
      'acme/tests',
      'acme/lint',
    ]);
    expect(changes).toEqual([
      [1, 0],
      [2, 1],
    ]);
    stop();
    lint.unset(['a--b']);
    expect(Object.keys(tests.getAll()['a--b'] ?? {})).toEqual(['acme/tests']);
    expect(tests.getAll()['a--c']?.['acme/lint']?.value).toBe('status-value:success');
    lint.unset();
    expect(tests.getAll()['a--c']).toEqual({});
    expect(changes).toHaveLength(2);
    expect(tests.typeId).toBe('acme/tests');
    expect(fullStatusStore.typeId).toBeUndefined();
  });

  test('a status of another type id throws, as in Storybook', () => {
    const { getStatusStoreByTypeId } = createStatusStore(createSharedStatuses());
    expect(() => {
      getStatusStoreByTypeId('acme/tests').set([status('a--b', 'other', 'status-value:error')]);
    }).toThrow('Status has typeId "other" but was added to store with typeId "acme/tests"');
  });

  test('full store: set any type, unset stories or everything, select', () => {
    const { getStatusStoreByTypeId, fullStatusStore } = createStatusStore(createSharedStatuses());
    fullStatusStore.set([
      status('a--b', 'x', 'status-value:new'),
      status('a--c', 'y', 'status-value:pending'),
    ]);
    fullStatusStore.unset(['a--b']);
    expect(Object.keys(fullStatusStore.getAll())).toEqual(['a--c']);
    const seen: string[] = [];
    const mine: string[] = [];
    fullStatusStore.onSelect((s) => {
      seen.push(s.map((x) => x.typeId).join(','));
    });
    getStatusStoreByTypeId('y').onSelect((s) => {
      mine.push(s.map((x) => x.storyId).join(','));
    });
    fullStatusStore.selectStatuses([status('a--b', 'x', 'status-value:new')]);
    fullStatusStore.selectStatuses([status('a--c', 'y', 'status-value:pending')]);
    expect(seen).toEqual(['x', 'y']);
    expect(mine).toEqual(['a--c']);
    fullStatusStore.unset();
    expect(fullStatusStore.getAll()).toEqual({});
  });

  test('remote changes are not reported as local ones', () => {
    const shared = createSharedStatuses();
    const local: number[] = [];
    shared.onStateChange((s, _before, source) => {
      if (source === undefined) local.push(Object.keys(s).length);
    });
    shared.setState({ 'a--b': {} }, 'preview');
    shared.setState((s) => ({ ...s, 'a--c': {} }));
    expect(local).toEqual([2]);
  });
});

describe('status values', () => {
  test('short names for the URL; related is affected', () => {
    expect(toStatusValue('error')).toBe('status-value:error');
    expect(toStatusValue('related')).toBe('status-value:affected');
    expect(toStatusValue('nope')).toBeUndefined();
    expect(statusValueShortName('status-value:affected')).toBe('related');
    expect(statusValueShortName('status-value:new')).toBe('new');
  });

  test('the most critical value wins', () => {
    expect(mostCriticalStatus([])).toBe('status-value:unknown');
    expect(mostCriticalStatus(['status-value:success', 'status-value:error'])).toBe(
      'status-value:error',
    );
    expect(mostCriticalStatus(['status-value:modified', 'status-value:new'])).toBe(
      'status-value:new',
    );
  });

  test('statuses from the other side are checked', () => {
    expect(toStatuses(null)).toEqual({});
    expect(
      toStatuses({
        'a--b': { ok: status('a--b', 'ok', 'status-value:error'), bad: { value: 'red' }, n: 1 },
        'a--c': 'nope',
      }),
    ).toEqual({ 'a--b': { ok: status('a--b', 'ok', 'status-value:error') } });
  });
});
