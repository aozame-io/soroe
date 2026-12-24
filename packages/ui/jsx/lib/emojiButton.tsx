/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { SmileIcon } from '#icons';
import { useEffect, useId, useRef, useState } from '#jsx';

import { cx } from '../../src/dom';
import { IconButton } from '../button';
import type { IconLike } from '../icon';
import type { Look } from '../look';
import { useWords } from './context';
import { EmojiPicker, type EmojiPickerProps } from './emojiPicker';
import { AUTO, holdPopover } from './popup';

import m from '../../src/motion.module.css';
import s from './emojiPicker.module.css';

export type EmojiButtonProps = Omit<
  EmojiPickerProps,
  'autoFocus' | 'className' | 'label' | 'style'
> &
  Look & {
    /** The name of the button and of the picker. `Emoji` in the language of the app without it: say what it is for, as `Add a reaction`. */
    label?: string;
    icon?: IconLike;
    /** The side of the button that the picker lines up with. */
    align?: 'start' | 'center' | 'end';
    /** Stays open after a choice, for more than one emoji. Escape or a press elsewhere closes it. */
    keepOpen?: boolean;
    disabled?: boolean;
  };

/**
 * A button that opens the emoji picker beside it: in the bar of a chat field or of an editor, or under
 * a message for a reaction. The picker and the names of the emoji load when it first opens.
 */
export function EmojiButton({
  label,
  icon,
  align = 'start',
  keepOpen = false,
  disabled = false,
  size,
  accent,
  onSelect,
  ...picker
}: EmojiButtonProps) {
  const words = useWords();
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  useEffect(
    () => (ref.current === null ? undefined : holdPopover(ref.current, align, setIsOpen)),
    [align],
  );
  const name = label ?? words.emoji;
  // The browser opens it, gives the focus back, and tells screen readers that the button opens it
  const opener: Record<string, string> = { command: 'toggle-popover', commandfor: id };
  return (
    <span className={s['anchor']}>
      <IconButton
        {...opener}
        icon={icon ?? <SmileIcon />}
        label={name}
        size={size}
        accent={accent}
        disabled={disabled}
      />
      <div
        {...AUTO}
        ref={ref}
        className={cx(s['pop'], m['pops'])}
        id={id}
        role="dialog"
        aria-label={name}
      >
        {isOpen ? (
          <EmojiPicker
            {...picker}
            label={name}
            autoFocus
            onSelect={(emoji, choice) => {
              if (!keepOpen) ref.current?.hidePopover();
              onSelect(emoji, choice);
            }}
          />
        ) : null}
      </div>
    </span>
  );
}
