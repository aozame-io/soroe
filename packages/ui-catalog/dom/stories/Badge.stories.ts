import type { Meta, StoryObj } from '@soroe/soroe';
import { badge, dot, TONES, type Tone } from '@soroe/ui';

import { row } from './row';

type Args = { label: string; tone: Tone };

/**
 * 短い言葉か数字を丸い枠で見せます。押せるものには使いません。
 *
 * - 色の意味は決まっている: `success` は成功、`danger` は失敗、`warning` は確認が要る・実行中、
 *   `accent` は選択中。意味が無ければ `neutral`
 * - 色だけで伝えない。`dot` の横には同じことを言う文字を必ず置く
 */
const meta: Meta<Args> = {
  title: '部品/Badge',
  args: { label: 'Pass', tone: 'success' },
  argTypes: { tone: { options: TONES, control: 'inline-radio' } },
  render: ({ label, tone }) => badge(label, tone),
};
export default meta;

export const Default: StoryObj<Args> = {};
export const Tones: StoryObj<Args> = {
  render: () => row(...TONES.map((tone) => badge(tone, tone))),
};
export const Dots: StoryObj<Args> = {
  render: () => row(...TONES.flatMap((tone) => [dot(tone), tone])),
};
