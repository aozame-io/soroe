/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useId, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { ariaBool } from '../aria';
import { Button, type ButtonProps } from '../button';

import s from './toggle.module.css';

export type ToggleButtonProps = Omit<ButtonProps, 'tone' | 'onChange' | 'opens' | 'closes'> & {
  pressed: boolean;
  onChange: (pressed: boolean) => void;
};

/** A button that stays pressed. Its label says the same in both states: `Bold`, not `Bold is off`. */
export function ToggleButton({ pressed, onChange, className, ...props }: ToggleButtonProps) {
  return (
    <Button
      {...props}
      className={cx(s['toggle'], className)}
      aria-pressed={ariaBool(pressed)}
      onClick={() => onChange(!pressed)}
    />
  );
}

export type SegmentedControlProps<Id extends string = string> = {
  /** What is chosen, for screen readers. */
  label: string;
  items: readonly { id: Id; title: ReactNode; disabled?: boolean }[];
  selected: Id | undefined;
  onSelect: (id: Id) => void;
  /** The name in the form that is sent. */
  name?: string;
};

/**
 * One of a few, all in sight, that takes effect at once. They are radio buttons: the Tab key goes to
 * the chosen one, the arrows choose. To switch between views use `Tabs`, for more than five `Select`.
 */
export function SegmentedControl<Id extends string>({
  label,
  items,
  selected,
  onSelect,
  name,
}: SegmentedControlProps<Id>) {
  const ownName = useId();
  return (
    <span className={s['segments']} role="radiogroup" aria-label={label}>
      {items.map(({ id, title, disabled = false }) => (
        <label key={id} className={s['segment']}>
          <input
            type="radio"
            name={name ?? ownName}
            value={id}
            checked={id === selected}
            disabled={disabled}
            onChange={() => onSelect(id)}
          />
          <span className={s['title']}>{title}</span>
        </label>
      ))}
    </span>
  );
}
