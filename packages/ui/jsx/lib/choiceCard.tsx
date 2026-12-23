/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ComponentProps, ReactNode } from '#jsx';

import { checkedOf } from '../../src/dom';
import { lookOf, type LookProps } from '../look';

import s from './choiceCard.module.css';

export type ChoiceCardProps = Omit<
  ComponentProps<'input'>,
  'type' | 'role' | 'checked' | 'onChange' | 'className' | 'size' | 'style' | 'title' | 'children'
> &
  Omit<LookProps, 'size'> & {
    type: 'radio' | 'checkbox';
    /** The choice, in a few words. */
    title: ReactNode;
    /** What choosing it means: a price, what comes with it. */
    children?: ReactNode;
    /** Before the words: an icon, a picture. */
    icon?: ReactNode;
    /** Left out, the browser keeps it: read it from the form, and start it with `defaultChecked`. */
    checked?: boolean | undefined;
    onChange?: ((checked: boolean) => void) | undefined;
  };

/**
 * A radio button or a checkbox as a card, all of which can be pressed: for a few choices that need a
 * line of explanation each, such as plans. Put them in `Choices`, with the same `name` for radio buttons.
 */
export function ChoiceCard({
  type,
  title,
  children,
  icon,
  checked,
  onChange,
  accent,
  className,
  style,
  ...props
}: ChoiceCardProps) {
  return (
    <label {...lookOf(s['card'], { accent, className, style })} data-choice-card="">
      <input
        {...props}
        {...(checked === undefined ? {} : { checked })}
        className={s['input']}
        type={type}
        onChange={(e: { target: EventTarget | null }) => onChange?.(checkedOf(e))}
      />
      <span className={s['ring']} />
      {icon !== undefined && (
        <span className={s['icon']} aria-hidden="true">
          {icon}
        </span>
      )}
      <span className={s['words']}>
        <span className={s['title']}>{title}</span>
        {children !== undefined && <span className={s['more']}>{children}</span>}
      </span>
    </label>
  );
}
