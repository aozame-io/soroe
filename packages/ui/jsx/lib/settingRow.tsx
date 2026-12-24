/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useId, useRef, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Button } from '../button';
import { useWords } from './context';
import { VisuallyHidden } from './layout';

import s from './settingRow.module.css';

/** What ties a control to the title and the description of its row. Spread it on the control. */
export type SettingControl = {
  id: string;
  'aria-describedby': string | undefined;
};

export type SettingRowProps = {
  /** The id of the control. Left out, it gets one of its own. */
  id?: string;
  /** What the setting is, in a few words. */
  title: ReactNode;
  /** What it changes, and for whom, below the title. */
  description?: ReactNode;
  /**
   * At the end of the row: a `Button`, a `Badge`. A control that needs a label is drawn by a
   * function, and the title becomes its label: `(control) => <Switch {...control} />`.
   */
  children?: ReactNode | ((control: SettingControl) => ReactNode);
  /** The control goes below the text and takes the whole width: a text field, a list of choices. */
  below?: boolean;
};

/**
 * One setting: its title and description, and its control at the end. Rows that follow each other
 * get a line between them: put them straight into a `Card`.
 */
export function SettingRow({ id: given, title, description, children, below }: SettingRowProps) {
  const ownId = useId();
  const id = given ?? ownId;
  const hasDescription = description !== undefined && description !== null && description !== '';
  const describedBy = hasDescription ? `${id}-description` : undefined;
  const isLabelled = typeof children === 'function';
  return (
    <div className={cx(s['row'], below === true && s['is-below'])}>
      <div className={s['text']}>
        {isLabelled ? (
          <label className={s['title']} htmlFor={id}>
            {title}
          </label>
        ) : (
          <div className={s['title']}>{title}</div>
        )}
        {hasDescription ? (
          <div className={s['description']} id={describedBy}>
            {description}
          </div>
        ) : null}
      </div>
      {children === undefined ? null : (
        <div className={s['control']}>
          {isLabelled ? children({ id, 'aria-describedby': describedBy }) : children}
        </div>
      )}
    </div>
  );
}

export type UnsavedBarProps = {
  /** Whether something is changed and not saved. The bar is on the page only then. */
  open: boolean;
  /** What the bar says: `You have unsaved changes`. */
  children?: ReactNode;
  /** Called by the button that saves. Left out, the button sends the form the bar is in, or `form`. */
  onSave?: () => void;
  /** Called by the button that puts the saved values back. */
  onReset: () => void;
  /** The id of the form the button sends, where the bar is not inside it. */
  form?: string;
  /** While it is saved: the button that saves waits, and the other one cannot be pressed. */
  busy?: boolean;
  /** Why it could not be saved, in place of the text. It is read at once. */
  error?: ReactNode;
  /** The name of the button that saves: `Save`. */
  saveLabel?: string;
  /** The name of the button that puts the saved values back: `Reset`. */
  resetLabel?: string;
};

/** The element that had the focus before it came into the bar, to give it back when the bar goes. */
function useFocusBack(open: boolean) {
  const barRef = useRef<HTMLDivElement | null>(null);
  const beforeRef = useRef<Element | null>(null);
  const insideRef = useRef(false);
  useEffect(() => {
    if (open || !insideRef.current) return;
    insideRef.current = false;
    const before = beforeRef.current;
    if (before instanceof HTMLElement && before.isConnected) before.focus();
  }, [open]);
  const onFocus = (event: { relatedTarget: unknown }): void => {
    const from = event.relatedTarget;
    if (from instanceof Element && barRef.current?.contains(from) !== true)
      beforeRef.current = from;
    insideRef.current = true;
  };
  const onBlur = (event: { relatedTarget: unknown }): void => {
    const to = event.relatedTarget;
    // The focus that goes nowhere went with the bar itself: `open` gives it back
    if (to instanceof Element && barRef.current?.contains(to) !== true) insideRef.current = false;
  };
  return { barRef, onFocus, onBlur };
}

/**
 * Says that something is changed and not saved, with the buttons to save it and to put it back. It
 * stays at the bottom of the window while the page scrolls. For settings that are saved together:
 * one that works at once, as a `Switch`, needs no bar.
 */
export function UnsavedBar({
  open,
  children,
  onSave,
  onReset,
  form,
  busy = false,
  error,
  saveLabel,
  resetLabel,
}: UnsavedBarProps) {
  const words = useWords();
  const { barRef, onFocus, onBlur } = useFocusBack(open);
  const text = children ?? words.unsaved;
  const isFailed = error !== undefined && error !== null && error !== false && error !== '';
  return (
    <>
      {/* Always there, so that a screen reader reads the text when the bar appears */}
      <VisuallyHidden status>{open && !isFailed ? text : null}</VisuallyHidden>
      {open ? (
        <div
          ref={barRef}
          className={cx(s['bar'], isFailed && s['is-failed'])}
          role="group"
          aria-label={typeof text === 'string' ? text : words.unsaved}
          onFocusCapture={onFocus}
          onBlurCapture={onBlur}
        >
          <div className={s['said']} role={isFailed ? 'alert' : undefined}>
            {isFailed ? error : text}
          </div>
          <div className={s['buttons']}>
            <Button quiet disabled={busy} onClick={onReset}>
              {resetLabel ?? words.putBack}
            </Button>
            <Button
              tone="primary"
              type={onSave === undefined ? 'submit' : 'button'}
              busy={busy}
              {...(form === undefined ? {} : { form })}
              {...(onSave === undefined ? {} : { onClick: onSave })}
            >
              {saveLabel ?? words.save}
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}
