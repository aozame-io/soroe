/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ArrowUpIcon, BackspaceIcon, CornerDownLeftIcon } from '#icons';
import { useEffect, useRef, useState, type ReactNode } from '#jsx';

import type { KeyEvent } from '../../src/keys';
import { useWords } from './context';
import { changeBefore, deleteBack, isTextField, typeText, type TextField } from './keyboardField';
import type { KeyboardKeyParts, KeyboardLayout } from './keyboardKeys';
import { keyBeside } from './keyboardNav';
import { columnsOf, isGap, randoms, rowsOf } from './keyboardRows';
import { KeyButton, KeyGap, KeyPad, KeyRow, type KeyTone } from './keyButton';
import type { Words } from './words';

export type KeyboardProps = {
  /** The keys: `numberKeys`, `decimalKeys`, `latinKeys`, `kanaKeys`, or a layout of the app's own. */
  layout: KeyboardLayout;
  /**
   * The id of the field it types into. The keyboard of the device then stays away from that field.
   * Without one it types into the field that has the focus, or had it last.
   */
  for?: string;
  /** What it is, for screen readers. */
  label?: string;
  /**
   * The typing keys stand at other places each time, so that nobody reads a PIN from where the
   * fingers go. Each key still says what it types.
   */
  shuffle?: boolean;
  /** Lets the keyboard of the device come up too for the field named by `for`. */
  deviceKeyboard?: boolean;
  disabled?: boolean;
  /** Hears every key, also where there is no field: a game, a pad of its own. */
  onKey?: (key: KeyboardKeyParts) => void;
  /** What the enter key does in a one-line field. Without it the form of the field is sent. */
  onEnter?: () => void;
  /** For its place on the page, such as the width. */
  className?: string;
};

type Shown = { plane: string; back?: string | undefined };
type Drawn = { label: ReactNode; name: string | undefined; tone: KeyTone; pressed?: boolean };

/** What stands on a key and how it is named, where the layout does not say. */
function drawn(key: KeyboardKeyParts, words: Words): Drawn {
  const { label, name } = key;
  if (key.act === 'backspace') {
    return {
      label: label ?? <BackspaceIcon />,
      name: name ?? words.backspace,
      tone: key.tone ?? 'strong',
    };
  }
  if (key.act === 'enter') {
    return {
      label: label ?? <CornerDownLeftIcon />,
      name: name ?? (label === undefined ? words.enter : undefined),
      tone: key.tone ?? 'accent',
    };
  }
  if (key.shift === true) {
    return {
      label: label ?? <ArrowUpIcon />,
      name: name ?? words.capitals,
      tone: key.tone ?? 'strong',
      pressed: key.pressed ?? false,
    };
  }
  return {
    label: label ?? key.type,
    name,
    tone: key.tone ?? 'plain',
    ...(key.pressed === undefined ? {} : { pressed: key.pressed }),
  };
}

/** An arrow key takes the focus to the key beside. */
function onArrow(e: KeyEvent): void {
  const from = document.activeElement;
  const to = from instanceof HTMLElement ? keyBeside(from, e.key) : undefined;
  if (to === undefined) return;
  // Not also a scroll of the page
  e.preventDefault();
  to.focus();
}

const byId = (id: string): Element | null => document.querySelector(`#${CSS.escape(id)}`);

/** The field named by an id, if something can be typed into it now. */
function fieldById(id: string): TextField | undefined {
  const el = byId(id);
  return isTextField(el) ? el : undefined;
}

/** Keeps the keyboard of the device away from the field while this one is on the screen. */
function useOwnKeys(id: string | undefined, isOff: boolean): void {
  useEffect(() => {
    const el = id === undefined || isOff ? null : byId(id);
    if (el === null) return undefined;
    const before = el.getAttribute('inputmode');
    el.setAttribute('inputmode', 'none');
    return () => {
      if (before === null) el.removeAttribute('inputmode');
      else el.setAttribute('inputmode', before);
    };
  }, [id, isOff]);
}

/** The field that had the focus last: a key that is reached with Tab takes the focus itself. */
function useLastField(): () => TextField | undefined {
  const lastRef = useRef<TextField | null>(null);
  useEffect(() => {
    const remember = (): void => {
      if (isTextField(document.activeElement)) lastRef.current = document.activeElement;
    };
    remember();
    document.addEventListener('focusin', remember);
    return () => document.removeEventListener('focusin', remember);
  }, []);
  return () => {
    if (isTextField(document.activeElement)) return document.activeElement;
    const last = lastRef.current;
    return last?.isConnected === true && isTextField(last) ? last : undefined;
  };
}

/** The numbers the keys are mixed by: new ones each time the keyboard comes, none on a server. */
function useMix(isMixed: boolean): number[] | undefined {
  const [mix, setMix] = useState<number[] | undefined>(undefined);
  useEffect(() => setMix(isMixed ? randoms() : undefined), [isMixed]);
  return mix;
}

/**
 * A keyboard on the screen, for a kiosk, a PIN, a touch screen or a game. It types into a field
 * at the caret and over what is selected, and the focus stays in the field. The keys are data:
 * digits, Latin letters and hiragana come along, and an app writes its own.
 */
export function Keyboard({
  layout,
  for: fieldId,
  label,
  shuffle = false,
  deviceKeyboard = false,
  disabled = false,
  onKey,
  onEnter,
  className,
}: KeyboardProps) {
  const words = useWords();
  const [first = ''] = Object.keys(layout.planes);
  const [shown, setShown] = useState<Shown>({ plane: first });
  const [stop, setStop] = useState('');
  const lastField = useLastField();
  const mix = useMix(shuffle);
  useOwnKeys(fieldId, deviceKeyboard);

  const isWaiting = shuffle && mix === undefined;
  const rows = rowsOf(layout.planes[shown.plane] ?? layout.planes[first] ?? [], mix);
  const ids = rows.flatMap((keys, r) =>
    keys.flatMap((key, c) => (isGap(key) ? [] : [`${String(r)}-${String(c)}`])),
  );
  const tabStop = ids.includes(stop) ? stop : ids[0];

  const press = (key: KeyboardKeyParts): void => {
    onKey?.(key);
    if (key.to !== undefined) {
      setShown({ plane: key.to, back: key.once === true ? shown.plane : undefined });
      return;
    }
    const field = fieldId === undefined ? lastField() : fieldById(fieldId);
    if (key.act === 'enter') {
      if (field instanceof HTMLTextAreaElement) typeText(field, '\n');
      else if (onEnter === undefined) {
        field?.form?.requestSubmit();
      } else {
        onEnter();
      }
      return;
    }
    if (field === undefined) return;
    if (key.act === 'backspace') deleteBack(field);
    else if (key.change !== undefined) changeBefore(field, key.change);
    else if (typeText(field, key.type ?? '') && shown.back !== undefined) {
      setShown({ plane: shown.back });
    }
  };
  return (
    <KeyPad
      columns={columnsOf(layout)}
      label={label ?? words.keyboard}
      lang={layout.lang}
      className={className}
      hidden={isWaiting}
      onKeyDown={onArrow}
    >
      {rows.map((keys, r) => (
        // oxlint-disable-next-line react/no-array-index-key -- a row is its place: the keys in it change with the plane, the row stays
        <KeyRow key={r}>
          {keys.map((key, c) => {
            const id = `${String(r)}-${String(c)}`;
            if (isGap(key)) return <KeyGap key={id} span={key.span} />;
            return (
              <KeyButton
                key={id}
                {...drawn(key, words)}
                span={key.span}
                repeat={key.act === 'backspace'}
                disabled={disabled || isWaiting}
                tabIndex={id === tabStop ? 0 : -1}
                onFocus={() => setStop(id)}
                onPress={() => press(key)}
              />
            );
          })}
        </KeyRow>
      ))}
    </KeyPad>
  );
}
