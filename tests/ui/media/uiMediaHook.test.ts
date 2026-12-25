/** `useMedia` of Soroe UI: it follows the element it is given, and draws again only for a change. */
import { afterEach, describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { clear, draw } from '../../stage';
import { audio, tell } from './fakeMedia';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { NO_MEDIA } = await import('../../../packages/ui/jsx/lib/media');

afterEach(clear);

describe('useMedia', () => {
  type Seen = { media?: ReturnType<typeof ui.useMedia>; draws: number };
  function Probe({ target, seen }: { target: Parameters<typeof ui.useMedia>[0]; seen: Seen }) {
    seen.media = ui.useMedia(target);
    seen.draws += 1;
    return null;
  }

  test('tells what the element does, and draws again only when a value is another', async () => {
    const el = audio({ duration: 200 });
    const seen: Seen = { draws: 0 };
    draw(Probe, { target: { current: el }, seen });
    await flush(60);
    expect(seen.media?.state.duration).toBe(200);
    const before = seen.draws;
    tell(el, 'progress');
    await flush(60);
    expect(seen.draws).toBe(before);
    el.currentTime = 3;
    tell(el, 'timeupdate');
    await flush(60);
    expect(seen.media?.state.time).toBe(3);
    expect(seen.draws).toBe(before + 1);
  });
  test('its controls stay the same ones, and move the element', async () => {
    const el = audio({ duration: 200 });
    const seen: Seen = { draws: 0 };
    draw(Probe, { target: el, seen });
    await flush(60);
    const first = seen.media?.controls;
    first?.seek(20);
    tell(el, 'seeking');
    await flush(60);
    expect(seen.media?.state.time).toBe(20);
    expect(seen.media?.controls).toBe(first);
  });
  test('hears a source inside that cannot be read', async () => {
    const el = audio();
    const source = document.createElement('source');
    el.append(source);
    const seen: Seen = { draws: 0 };
    draw(Probe, { target: el, seen });
    await flush(60);
    Reflect.set(el, 'error', { code: 4 });
    tell(source, 'error');
    await flush(60);
    expect(seen.media?.state.error).toBe('unsupported');
  });
  test('goes over to another element, and to none', async () => {
    const [a, b] = [audio({ duration: 10 }), audio({ duration: 20 })];
    const seen: Seen = { draws: 0 };
    draw(Probe, { target: a, seen });
    await flush(60);
    draw(Probe, { target: b, seen });
    await flush(60);
    expect(seen.media?.state.duration).toBe(20);
    a.duration = 11;
    tell(a, 'durationchange');
    await flush(60);
    expect(seen.media?.state.duration).toBe(20);
    draw(Probe, { target: undefined, seen });
    await flush(60);
    expect(seen.media?.state).toEqual(NO_MEDIA);
    draw(Probe, { target: { current: null }, seen });
    await flush(60);
    expect(seen.media?.state).toEqual(NO_MEDIA);
  });
  test('stops listening when it is taken away', async () => {
    const el = audio({ duration: 10 });
    const seen: Seen = { draws: 0 };
    draw(Probe, { target: el, seen });
    await flush(60);
    clear();
    const before = seen.draws;
    el.duration = 11;
    tell(el, 'durationchange');
    await flush(60);
    expect(seen.draws).toBe(before);
  });
});
