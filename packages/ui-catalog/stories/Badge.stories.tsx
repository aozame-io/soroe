/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { Badge, Dot, type BadgeProps } from '@soroe/ui/preact';

import s from './layout.module.css';

const TONES = ['neutral', 'accent', 'success', 'warning', 'danger'] as const;

/**
 * 短い言葉か数字を丸い枠で見せます。押せるものには使いません。
 *
 * 色だけで伝えません。`Dot` の横には、同じことを言う文字を必ず置きます。
 */
const meta: Meta<BadgeProps> = {
  title: '部品/Badge',
  component: Badge,
  subcomponents: { Dot },
  args: { children: 'Pass', tone: 'success' },
  argTypes: { tone: { options: TONES, control: 'inline-radio' } },
};
export default meta;

export const Default: StoryObj<BadgeProps> = {};
export const Tones: StoryObj<BadgeProps> = {
  render: () => (
    <div className={s['row']}>
      {TONES.map((tone) => (
        <Badge key={tone} tone={tone}>
          {tone}
        </Badge>
      ))}
    </div>
  ),
};
export const Dots: StoryObj<BadgeProps> = {
  render: () => (
    <div className={s['row']}>
      {TONES.map((tone) => (
        <span key={tone}>
          <Dot tone={tone} /> {tone}
        </span>
      ))}
    </div>
  ),
};
