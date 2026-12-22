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
 * アプリのいちばん外に 1 つ置きます。中の部品ぜんぶに、言葉・国・テーマが届きます。
 *
 * - 中から変えるときは `useUi()`。`{ locale, theme, setLocale, setTheme }` が返る
 * - テーマは CSS の変数だけで変わるので、部品は描き直さない。言葉は、使っている部品だけを描き直す
 * - `words` は部品が自分で言う言葉（「閉じる」「次の月」）。英語は入っていて、ほかは `{ ja, 'zh-Hans': zhHans }` のように要るものだけ渡す
 * - 用意のない言葉は、同じ形で書いて渡す（`{ fr: { close: 'Fermer' } }`）。足りないところは英語になる
 * - 選んだものを次も使うなら、`onChange` で受けて保存し、次に `locale` と `theme` で渡す
 * - `theme="system"` は、端末の設定に合わせる
 * - 中にもう 1 つ置くと、そこだけ変えられる。置かなくても部品は動く（ライトで、言葉はページの `lang`）
 */
const meta: Meta<UiProviderProps> = {
  title: '部品/UiProvider',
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
/** 中にもう 1 つ。渡した国だけが変わり、テーマは外のまま。向きも国に合わせて右からになる。 */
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
