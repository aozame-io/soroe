/** `configureActions` (Storybook's `storybook/actions`): `depth` in the preview, `limit` and `clearOnStoryChange` in the panel. */
import { afterEach, beforeAll, describe, expect, test } from 'bun:test';

import { configureActions } from '../../src/actions';
import { actionLog } from '../../src/shared/channel/serialize';
import { deliver, flush, setupDom } from '../support/dom';
import {
  $,
  $$,
  bootManager,
  entry,
  managerConfigScript,
  path,
  type Boot,
} from '../support/managerBoot';
import { range } from '../support/range';

setupDom(managerConfigScript());

/** `{ a: { a: … } }`, `levels` objects deep. */
const nested = (levels: number): unknown => (levels === 0 ? 'end' : { a: nested(levels - 1) });
const depthOf = (value: unknown): number =>
  typeof value === 'object' && value !== null && 'a' in value ? 1 + depthOf(value.a) : 0;

describe('configureActions in the preview', () => {
  afterEach(() => {
    configureActions({ limit: undefined, clearOnStoryChange: undefined, depth: undefined });
  });

  test("Storybook's defaults: 10 levels of the arguments, nothing for the panel to change", () => {
    const log = actionLog([nested(20), 'text']);
    expect(depthOf(log.args[0])).toBe(11);
    expect(log.args[1]).toBe('text');
    expect(log).not.toHaveProperty('limit');
    expect(log).not.toHaveProperty('keep');
  });

  test('depth, limit and clearOnStoryChange are sent along', () => {
    configureActions({ depth: 2, limit: 3, clearOnStoryChange: false });
    const log = actionLog([nested(20)]);
    expect(depthOf(log.args[0])).toBe(3);
    expect(log.limit).toBe(3);
    expect(log.keep).toBe(true);
    // Called again, only what is named changes; without options nothing does
    configureActions({ clearOnStoryChange: true });
    configureActions();
    expect(actionLog([])).toEqual({ args: [], limit: 3 });
    configureActions({ limit: 0 });
    expect(actionLog([])).toEqual({ args: [] });
  });
});

describe('the Actions panel', () => {
  let booted: Boot;
  /** The story on screen: the preview says which story an action comes from. */
  const shown = (): string => path()?.split('/').at(-1) ?? '';
  const action = async (name: string, more: Record<string, unknown> = {}): Promise<void> => {
    deliver(
      { type: 'action', id: shown(), name, args: [], time: Date.now(), ...more },
      booted.preview.win,
    );
    await flush();
  };
  const names = (): (string | null)[] =>
    $$('.soroe-panel-list [role="tree"]').map((el) => el.getAttribute('aria-label'));

  beforeAll(async () => {
    booted = await bootManager({
      url: '/?path=/story/button--one',
      entries: [entry('Button', 'One'), entry('Button', 'Two')],
    });
    $('[data-panel="actions"][role="tab"]').click();
    await flush();
  });

  test('keeps 50 entries, or as many as `limit` says: the oldest go first', async () => {
    range(0, 52).forEach((i) => {
      deliver(
        { type: 'action', id: shown(), name: `call${String(i)}`, args: [], time: i },
        booted.preview.win,
      );
    });
    await flush();
    expect(names()).toHaveLength(50);
    expect(names().at(-1)).toBe('call2');
    await action('a', { limit: 2 });
    expect(names()).toEqual(['a', 'call51']);
  });

  test('another story clears them, unless clearOnStoryChange is false', async () => {
    await action('kept', { keep: true });
    booted.api.selectStory('button--two');
    await flush();
    expect(names()).toContain('kept');
    await action('gone');
    booted.api.selectStory('button--one');
    await flush();
    expect(names()).toEqual([]);
  });
});
