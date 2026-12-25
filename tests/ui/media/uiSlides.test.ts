/** Rows that scroll sideways and stop at each child: the carousel, and the large pictures of a gallery. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom, waitFor } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';
import { laidOut, motion, setupRows } from './rows';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { nearestOf, placeIn } = await import('../../../packages/ui/jsx/lib/snap');

setupRows();
afterEach(clear);

const SLIDES = ['One', 'Two', 'Three'] as const;
const count = (): string => one('.soroe-count').textContent;

describe('where a row is', () => {
  test('the child that starts nearest to the start of the row shows', () => {
    expect(nearestOf([0, 100, 200])).toBe(0);
    expect(nearestOf([-100, 0, 100])).toBe(1);
    expect(nearestOf([-160, -60, 40])).toBe(2);
    expect(nearestOf([-140, -40, 60])).toBe(1);
    expect(nearestOf([])).toBe(0);
  });
  test('a place stays in the row, or goes round with wraps', () => {
    expect([placeIn(-1, 3), placeIn(1, 3), placeIn(3, 3), placeIn(2, 0)]).toEqual([0, 1, 2, 0]);
    expect([placeIn(3, 3, true), placeIn(-1, 3, true), placeIn(0, 0, true)]).toEqual([0, 2, 0]);
  });
});

describe('a carousel', () => {
  test('is a named region of slides, each with its place', () => {
    draw(ui.Carousel, { label: 'Places', slides: SLIDES, className: 'mine' });
    const root = one('section');
    expect([
      root.className,
      root.getAttribute('aria-roledescription'),
      root.getAttribute('aria-label'),
    ]).toEqual(['soroe-carousel mine', 'carousel', 'Places']);
    expect(
      all('.soroe-slide').map((el) => [
        el.getAttribute('aria-roledescription'),
        el.getAttribute('aria-label'),
        el.textContent,
      ]),
    ).toEqual([
      ['slide', '1 of 3', 'One'],
      ['slide', '2 of 3', 'Two'],
      ['slide', '3 of 3', 'Three'],
    ]);
    expect([one('.soroe-track').tabIndex, one('.soroe-track').getAttribute('aria-live')]).toEqual([
      0,
      'polite',
    ]);
    expect(count()).toBe('1 of 3');
  });
  test('the buttons go one on and back, and say so at the ends without losing the focus', async () => {
    const onIndexChange = mock();
    draw(ui.Carousel, { label: 'Places', slides: SLIDES, onIndexChange });
    await flush(60);
    laidOut('.soroe-track');
    expect(named('Previous').getAttribute('aria-disabled')).toBe('true');
    expect(named('Previous').hasAttribute('disabled')).toBe(false);
    named('Previous').click();
    expect(count()).toBe('1 of 3');
    named('Next').click();
    await waitFor(() => count() === '2 of 3');
    // Two presses in a row are two steps, also before the row has moved
    named('Previous').click();
    named('Next').click();
    named('Next').click();
    await waitFor(() => count() === '3 of 3');
    expect(named('Next').getAttribute('aria-disabled')).toBe('true');
    expect(onIndexChange.mock.calls.map(([index]) => index as number).at(-1)).toBe(2);
  });
  test('the dots go to a slide, and the one that shows is marked', async () => {
    draw(ui.Carousel, { label: 'Places', slides: SLIDES });
    await flush(60);
    laidOut('.soroe-track');
    expect(all('.soroe-dot').map((dot) => dot.getAttribute('aria-current'))).toEqual([
      'true',
      null,
      null,
    ]);
    named('Slide 3').click();
    await waitFor(() => named('Slide 3').getAttribute('aria-current') === 'true');
    expect(count()).toBe('3 of 3');
  });
  test('scrolling by hand is followed', async () => {
    draw(ui.Carousel, { label: 'Places', slides: SLIDES });
    await flush(60);
    const track = laidOut('.soroe-track');
    track.dispatchEvent(new Event('pointerdown'));
    track.scrollBy({ left: 90 });
    await waitFor(() => count() === '2 of 3');
    track.dispatchEvent(new Event('wheel'));
    track.scrollBy({ left: -90 });
    await waitFor(() => count() === '1 of 3');
  });
  test('several side by side: the last step is the one that shows the last slide, each as wide as its share', async () => {
    draw(ui.Carousel, { label: 'Places', slides: SLIDES, perView: 2, hideDots: true });
    await flush(60);
    laidOut('.soroe-track');
    expect(one('.soroe-slide').style.width).toContain('/ 2');
    expect(all('.soroe-dot')).toEqual([]);
    named('Next').click();
    await waitFor(() => count() === '2 of 3');
    expect(named('Next').getAttribute('aria-disabled')).toBe('true');
  });
  test('one slide has no dots', () => {
    draw(ui.Carousel, { label: 'Places', slides: ['One'] });
    expect(all('.soroe-dot')).toEqual([]);
  });
});

describe('a carousel that goes on by itself', () => {
  test('moves, starts over after the last, and is not read out meanwhile', async () => {
    draw(ui.Carousel, { label: 'Places', slides: ['One', 'Two'], autoplay: 0.05 });
    await waitFor(() => all('[aria-label="Stop the slides"]').length === 1);
    laidOut('.soroe-track');
    expect(one('.soroe-track').getAttribute('aria-live')).toBe('off');
    await waitFor(() => count() === '2 of 2');
    await waitFor(() => count() === '1 of 2');
  });
  test('the first button stops and starts it', async () => {
    draw(ui.Carousel, { label: 'Places', slides: SLIDES, autoplay: 0.05 });
    await waitFor(() => all('[aria-label="Stop the slides"]').length === 1);
    laidOut('.soroe-track');
    expect(one('section button').getAttribute('aria-label')).toBe('Stop the slides');
    named('Stop the slides').click();
    await flush(0);
    // On a busy computer it can have gone on once before the press
    const stopped = count();
    await flush(150);
    expect([count(), one('.soroe-track').getAttribute('aria-live')]).toEqual([stopped, 'polite']);
    named('Start the slides').click();
    await waitFor(() => count() !== stopped);
  });
  test('waits while the pointer or the focus is in it, also when the other one leaves', async () => {
    draw(ui.Carousel, { label: 'Places', slides: SLIDES, autoplay: 0.05 });
    await waitFor(() => all('[aria-label="Stop the slides"]').length === 1);
    laidOut('.soroe-track');
    const pointer = (type: 'pointerenter' | 'pointerleave'): boolean =>
      one('section').dispatchEvent(new Event(type));
    const focus = (type: 'focusin' | 'focusout'): boolean =>
      one('.soroe-track').dispatchEvent(new FocusEvent(type, { bubbles: true }));
    const stays = async (): Promise<void> => {
      const now = count();
      await flush(250);
      expect(count()).toBe(now);
    };
    const goesOn = async (): Promise<void> => {
      const now = count();
      await waitFor(() => count() !== now);
    };
    // It is really on its way before anything holds it
    await goesOn();
    pointer('pointerenter');
    await stays();
    focus('focusin');
    pointer('pointerleave');
    await stays();
    pointer('pointerenter');
    focus('focusout');
    await stays();
    pointer('pointerleave');
    await goesOn();
  });
  test('does not start for people who asked for less motion, until they press', async () => {
    motion.less = true;
    draw(ui.Carousel, { label: 'Places', slides: SLIDES, autoplay: 0.05 });
    await flush(150);
    laidOut('.soroe-track');
    expect(count()).toBe('1 of 3');
    named('Start the slides').click();
    await waitFor(() => count() === '2 of 3');
  });
  test('without autoplay there is no such button', () => {
    draw(ui.Carousel, { label: 'Places', slides: SLIDES });
    expect(
      all('section button')
        .map((b) => b.getAttribute('aria-label'))
        .slice(0, 2),
    ).toEqual(['Previous', 'Next']);
  });
});
