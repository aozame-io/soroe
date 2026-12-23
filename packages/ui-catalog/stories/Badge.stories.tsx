/** @jsxImportSource #jsx */
import { CheckIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { Badge, Dot, type BadgeProps } from '@soroe/ui/preact';

import s from './layout.module.css';

const TONES = ['neutral', 'accent', 'success', 'warning', 'danger'] as const;

/**
 * A short word or a number in a rounded frame. Not for anything that can be pressed.
 *
 * Color is never the only signal: a `Dot` always has text beside it that says the same.
 */
const meta: Meta<BadgeProps> = {
  title: 'Components/Badge',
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
/** `icon` puts an icon before the words, in their color. The words still say it all. */
export const WithIcon: StoryObj<BadgeProps> = { args: { icon: <CheckIcon /> } };
