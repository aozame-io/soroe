/** What a country has: calendars, days off, digits, and the day it is there. */
import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test';

import type { ComponentChildren } from '#preact';

import { get } from '../../chooseLists';
import { flush, setupDom } from '../../dom';

setupDom();
const { jsx, render } = await import('#preact');
const ui = await import('../../../packages/ui/jsx/index');
const dates = await import('../../../packages/ui/jsx/lib/dates');
const { typedDate } = await import('../../../packages/ui/jsx/lib/dateParts');

const zone = process.env.TZ;
afterAll(() => {
  if (zone === undefined) delete process.env.TZ;
  else process.env.TZ = zone;
});
afterEach(() => render(null, document.body));
const draw = async (view: ComponentChildren): Promise<void> => {
  render(view, document.body);
  await flush(60);
};

describe('a calendar', () => {
  const LABELS = { today: '2026-12-22', previousLabel: 'Back', nextLabel: 'On' };
  const calendar = (locale: string, props = {}) => {
    render(null, document.body);
    return draw(
      jsx(ui.Calendar, { ...LABELS, locale, value: '2026-12-10', onChange: mock(), ...props }),
    );
  };
  const title = (): string | null => get('[aria-live]').textContent;
  test('has the months, the digits and the direction of the country', async () => {
    await calendar('fa-IR');
    expect(document.querySelectorAll('[data-day]')).toHaveLength(30);
    expect(get('[data-day="2026-11-22"]').textContent).toBe('۱');
    expect(get('[lang="fa-IR"]').dir).toBe('rtl');
    expect(get('th').textContent).toHaveLength(1);
    get('button[aria-label="On"]').click();
    await flush(60);
    expect(get('[data-day][tabindex="0"]').dataset['day']).toBe('2027-01-09');
    await calendar('ja-JP');
    expect(get('[data-day="2026-12-01"]').textContent).toBe('1');
    expect(title()).toBe('2026年12月');
  });
  test('the years of other calendars are as long as they are', async () => {
    const { addYears } = await import('../../../packages/ui/jsx/lib/calendars');
    // 5784 has 13 months, 5785 has 12
    expect(addYears('2023-09-16', 1, 'hebrew')).toBe('2024-10-03');
    expect(addYears('2024-10-03', 1, 'hebrew')).toBe('2025-09-23');
    expect(addYears('2026-09-11', -1, 'coptic')).toBe('2025-09-11');
    expect(addYears('2024-02-29', 1)).toBe('2025-02-28');
  });
  test('a noted day has its note in its name, and below', async () => {
    await calendar('en-US', {
      noteOf: (day: string) => (day === '2026-12-25' ? 'Christmas' : undefined),
    });
    const christmas = get('[data-day="2026-12-25"]');
    expect(christmas.getAttribute('aria-label')).toBe('Friday, December 25, 2026, Christmas');
    expect(document.body.textContent).not.toContain('Christmas');
    christmas.dispatchEvent(new MouseEvent('mouseenter'));
    await flush(60);
    expect(document.body.textContent).toContain('Dec 25 Christmas');
    get('table').dispatchEvent(new MouseEvent('mouseleave'));
    await flush(60);
    expect(document.body.textContent).not.toContain('Christmas');
  });
});

test('today is the day of the place, also when the clocks change', () => {
  // Summer time begins in New York at 07:00 UTC on 2026-03-08
  const at = (time: string): Date => new Date(`${time}Z`);
  expect(dates.todayIn('America/New_York', at('2026-03-08T04:59:59'))).toBe('2026-03-07');
  expect(dates.todayIn('America/New_York', at('2026-03-09T03:59:59'))).toBe('2026-03-08');
  expect(dates.todayIn('Asia/Tokyo', at('2026-12-21T15:00:00'))).toBe('2026-12-22');
  expect(dates.todayIn('Pacific/Kiritimati', at('2026-12-31T10:00:00'))).toBe('2027-01-01');
  ['America/New_York', 'Asia/Tokyo', 'America/Sao_Paulo', 'Pacific/Apia'].forEach((place) => {
    process.env.TZ = place;
    // A day has no time: neither a missing hour nor a skipped day (Samoa, 2011-12-30) moves it
    expect(dates.addDays('2026-03-07', 2)).toBe('2026-03-09');
    expect(dates.addDays('2011-12-29', 1)).toBe('2011-12-30');
    expect(typedDate('en-US').textsOf('2026-03-08')).toMatchObject({ day: '08' });
  });
});

test('what a country has', () => {
  expect(['en-US', 'en-GB', 'ar-EG', 'ja-JP'].map(dates.weekStartOf)).toEqual([0, 1, 6, 0]);
  expect(['en-US', 'ar-EG', 'fa-IR'].map(dates.weekendOf)).toEqual([[0, 6], [5, 6], [5]]);
  expect(['ja-JP', 'ar-EG'].map(dates.directionOf)).toEqual(['ltr', 'rtl']);
});

test('the pages of a list are in the digits of the country', async () => {
  const props = { label: 'Pages', previousLabel: 'Back', nextLabel: 'On', page: 2, count: 3 };
  await draw(jsx(ui.Pagination, { ...props, locale: 'ar-EG', href: (n) => `#${String(n)}` }));
  expect(get('[aria-current="page"]').textContent).toBe('٢');
});
