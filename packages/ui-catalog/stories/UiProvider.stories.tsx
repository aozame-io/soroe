/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor } from '@soroe/soroe/test';
import {
  Calendar,
  Card,
  DateRangePicker,
  ja,
  Pagination,
  SegmentedControl,
  Slider,
  Stack,
  UiProvider,
  useUi,
  zhHans,
  type DateRange,
  type Theme,
  type UiProviderProps,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

import surface from './surface.module.css';

/**
 * One goes around the whole app. Language, country and theme reach every component in it.
 *
 * - To change them from inside, use `useUi()`: it returns `{ locale, theme, setLocale, setTheme }`
 * - A theme changes CSS variables only, so no component is drawn again. A language draws again only
 *   the components that use words
 * - `words` are what the components say themselves, such as "Close" and "Next month". English is
 *   built in. Pass only the others you need: `{ ja, 'zh-Hans': zhHans }`
 * - For any other language, write them in the same form (`{ fr: { close: 'Fermer' } }`). What is
 *   missing is in English
 * - To remember a choice, save it in `onChange` and pass it as `locale` and `theme` next time
 * - `theme="system"` follows the device
 * - Put another one inside to change a part. Without any, components work too: light, in the `lang`
 *   of the page
 */
const meta: Meta<UiProviderProps> = {
  title: 'Components/UiProvider',
  component: UiProvider,
  args: {
    locale: 'ja-JP',
    theme: 'light',
    words: { ja, 'zh-Hans': zhHans },
    onChange: fn(),
  },
};
export default meta;

const LOCALES = [
  { id: 'ja-JP', title: '日本語' },
  { id: 'en-US', title: 'English' },
  { id: 'zh-CN', title: '简体中文' },
  { id: 'ar-EG', title: 'العربية' },
];
const THEMES: { id: Theme; title: string }[] = [
  { id: 'light', title: 'Light' },
  { id: 'dark', title: 'Dark' },
  { id: 'system', title: 'System' },
];

/** The switches that an app has in its header. */
function Switches() {
  const { locale = 'en-US', theme, setLocale, setTheme } = useUi();
  return (
    <Stack>
      <SegmentedControl label="Language" items={LOCALES} selected={locale} onSelect={setLocale} />
      <SegmentedControl label="Theme" items={THEMES} selected={theme} onSelect={setTheme} />
    </Stack>
  );
}
function Parts({ pages = 'Pages' }: { pages?: string }) {
  const [day, setDay] = useState('2026-12-22');
  const [range, setRange] = useState<DateRange>({ start: '2026-12-22', end: '2026-12-26' });
  const [amount, setAmount] = useState(70);
  return (
    <Stack>
      <Calendar today="2026-12-22" value={day} onChange={setDay} />
      <DateRangePicker value={range} onChange={setRange} />
      <Slider aria-label="Amount" value={amount} onChange={setAmount} />
      <Pagination label={pages} page={2} count={9} href={(page) => `#${String(page)}`} />
    </Stack>
  );
}

export const Default: StoryObj<UiProviderProps> = {
  render: (args) => (
    <UiProvider {...args}>
      <div className={surface['surface']}>
        <Stack>
          <Switches />
          <Parts />
        </Stack>
      </div>
    </UiProvider>
  ),
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('button', { name: '次の月' })).toBeVisible();
    await userEvent.click(canvas.getByText('简体中文'));
    await waitFor(() => expect(canvas.getByRole('button', { name: '下个月' })).toBeVisible());
    await expect(args.onChange).toHaveBeenCalledWith({ locale: 'zh-CN', theme: 'light' });
    await userEvent.click(canvas.getByText('Dark'));
    await waitFor(() =>
      expect(canvas.getByRole('grid').closest('[data-soroe-theme]')).toHaveAttribute(
        'data-soroe-theme',
        'dark',
      ),
    );
    await userEvent.click(canvas.getByText('Light'));
    await userEvent.click(canvas.getByText('日本語'));
    await waitFor(() => expect(canvas.getByRole('button', { name: '次の月' })).toBeVisible());
  }),
};
/**
 * One inside another. Only the country it is given changes, and the theme stays that of the outer
 * one. The direction follows the country: right to left.
 */
export const Nested: StoryObj<UiProviderProps> = {
  render: (args) => (
    <UiProvider {...args}>
      <div className={surface['surface']}>
        <Parts />
      </div>
      <UiProvider locale="ar-EG">
        <div className={surface['surface']}>
          <Card>
            <Parts pages="Pages inside" />
          </Card>
        </div>
      </UiProvider>
    </UiProvider>
  ),
};
