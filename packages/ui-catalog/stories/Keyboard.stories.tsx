/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';
import {
  decimalKeys,
  kanaKeys,
  Keyboard,
  latinKeys,
  numberKeys,
  PasswordField,
  Stack,
  TextArea,
  TextField,
  type KeyboardLayout,
  type KeyboardProps,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * A keyboard on the screen, for a kiosk, a PIN, a touch screen or a game.
 *
 * - `for` is the id of the field it types into. It types at the caret and over what is selected,
 *   the focus stays in the field, and the keyboard of the device stays away from that field
 * - `layout` is the keys, as data: `numberKeys`, `decimalKeys`, `latinKeys` and `kanaKeys` come
 *   along, and an app writes its own
 * - The key that deletes goes on while it is held
 * - Hiragana are typed as they are. Kanji are not offered: that would need a dictionary
 * - With a real keyboard, Tab reaches the keys and the arrow keys go from key to key
 */
const meta: Meta<KeyboardProps> = {
  title: 'Components/Keyboard',
  component: Keyboard,
  args: {
    layout: latinKeys,
    shuffle: false,
    disabled: false,
    onKey: fn(),
    onEnter: fn(),
  },
  argTypes: {
    layout: { control: false },
  },
};
export default meta;

type Canvas = { findByRole: (role: string, options: object) => Promise<HTMLElement> };
/** Waits for the key: another plane is drawn a moment after the key that asks for it. */
const key = (canvas: Canvas, name: string): Promise<HTMLElement> =>
  canvas.findByRole('button', { name });

export const Default: StoryObj<KeyboardProps> = {
  render: (args) => (
    <Stack gap="l">
      <TextField id="keyboard-name" aria-label="Name" />
      <Keyboard {...args} for="keyboard-name" />
    </Stack>
  ),
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    const field = canvas.getByRole<HTMLInputElement>('textbox', { name: 'Name' });
    field.focus();
    await userEvent.click(await key(canvas, 'Capitals'));
    await userEvent.click(await key(canvas, 'M'));
    // One capital, then small letters again
    await userEvent.click(await key(canvas, 'i'));
    await userEvent.click(await key(canvas, 'o'));
    await expect(field).toHaveValue('Mio');
    await expect(field).toHaveFocus();
    await expect(field).toHaveAttribute('inputmode', 'none');
    await userEvent.click(await key(canvas, 'Delete'));
    await expect(field).toHaveValue('Mi');
    await userEvent.click(await key(canvas, 'Enter'));
    await expect(args.onEnter).toHaveBeenCalledTimes(1);
  }),
};

type User = { click: (el: HTMLElement) => Promise<void> };
/** Presses the keys one after the other. */
async function pressAll(canvas: Canvas, user: User, names: string[]): Promise<void> {
  const [name, ...rest] = names;
  if (name === undefined) return;
  await user.click(await key(canvas, name));
  await pressAll(canvas, user, rest);
}

const pinField = (args: KeyboardProps) => (
  <Stack gap="l">
    <PasswordField id="keyboard-pin" aria-label="PIN" maxLength={4} autoComplete="off" />
    <Keyboard {...args} for="keyboard-pin" />
  </Stack>
);

/** Digits alone. The field takes four, and what is typed past them is left out. */
export const Pin: StoryObj<KeyboardProps> = {
  args: { layout: numberKeys },
  render: pinField,
  play: inEnglish(async ({ canvasElement, canvas, userEvent }) => {
    await pressAll(canvas, userEvent, ['1', '2', '3', '4', '5']);
    await expect(canvasElement.querySelector('input')).toHaveValue('1234');
  }),
};

/**
 * `shuffle` puts the digits at other places each time the keyboard comes, so that nobody reads the
 * PIN from where the fingers go. Each key still says its digit to a screen reader.
 */
export const Shuffled: StoryObj<KeyboardProps> = {
  args: { layout: numberKeys, shuffle: true },
  render: pinField,
  parameters: { visual: { disable: true } },
  play: inEnglish(async ({ canvasElement, canvas, userEvent }) => {
    await userEvent.click(await key(canvas, '7'));
    await userEvent.click(await key(canvas, '0'));
    await expect(canvasElement.querySelector('input')).toHaveValue('70');
  }),
};

/** An amount: `decimalKeys` has a decimal point. */
export const Amount: StoryObj<KeyboardProps> = {
  args: { layout: decimalKeys },
  render: (args) => (
    <Stack gap="l">
      <TextField id="keyboard-amount" aria-label="Amount" />
      <Keyboard {...args} for="keyboard-amount" />
    </Stack>
  ),
};

/** Hiragana. The marks are pressed after the letter: か, then ゛, gives が. */
export const Hiragana: StoryObj<KeyboardProps> = {
  args: { layout: kanaKeys },
  render: (args) => (
    <Stack gap="l">
      <TextField id="keyboard-kana" aria-label="Name in hiragana" lang="ja" />
      <Keyboard {...args} for="keyboard-kana" />
    </Stack>
  ),
  play: async ({ canvasElement, canvas, userEvent }) => {
    await pressAll(canvas, userEvent, ['か', '濁点', 'つ', '小さい文字', 'こ', 'う']);
    await expect(canvasElement.querySelector('input')).toHaveValue('がっこう');
  },
};

/** Without `for` it types into the field that has the focus, or had it last. */
export const AnyField: StoryObj<KeyboardProps> = {
  render: (args) => (
    <Stack gap="l">
      <TextField aria-label="Title" inputMode="none" />
      <TextArea aria-label="Note" inputMode="none" rows={3} />
      <Keyboard {...args} />
    </Stack>
  ),
  play: inEnglish(async ({ canvas, userEvent }) => {
    const note = canvas.getByRole<HTMLTextAreaElement>('textbox', { name: 'Note' });
    note.focus();
    await userEvent.click(await key(canvas, 'a'));
    await userEvent.click(await key(canvas, 'Enter'));
    await userEvent.click(await key(canvas, 'b'));
    await expect(note).toHaveValue('a\nb');
  }),
};

const hexKeys: KeyboardLayout = {
  planes: {
    hex: [
      ['7', '8', '9', 'A'],
      ['4', '5', '6', 'B'],
      ['1', '2', '3', 'C'],
      ['0', 'F', 'E', 'D'],
      [
        { act: 'backspace', span: 2 },
        { act: 'enter', label: 'OK', span: 2 },
      ],
    ],
  },
};

/** A layout of the app's own: rows of keys, where a key is a character or an object. */
export const OwnLayout: StoryObj<KeyboardProps> = {
  args: { layout: hexKeys },
  render: (args) => (
    <Stack gap="l">
      <TextField id="keyboard-hex" aria-label="Color code" maxLength={6} />
      <Keyboard {...args} for="keyboard-hex" />
    </Stack>
  ),
};

const moveKeys: KeyboardLayout = {
  planes: {
    moves: [
      ['', { type: 'up', label: '↑', name: 'Up' }, ''],
      [
        { type: 'left', label: '←', name: 'Left' },
        { type: 'down', label: '↓', name: 'Down' },
        { type: 'right', label: '→', name: 'Right' },
      ],
    ],
  },
};

function Moves(props: KeyboardProps) {
  const [moves, setMoves] = useState<string[]>([]);
  return (
    <Stack gap="l">
      <p aria-live="polite">{moves.length === 0 ? 'Press a key.' : moves.join(' ')}</p>
      <Keyboard
        {...props}
        label="Moves"
        onKey={(pressed) => {
          setMoves([...moves.slice(-7), pressed.type ?? '']);
          props.onKey?.(pressed);
        }}
      />
    </Stack>
  );
}

/** Without a field: `onKey` hears every key, as for a game. */
export const WithoutField: StoryObj<KeyboardProps> = {
  args: { layout: moveKeys },
  render: (args) => <Moves {...args} />,
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    await userEvent.click(await key(canvas, 'Up'));
    await expect(args.onKey).toHaveBeenCalledWith(expect.objectContaining({ type: 'up' }));
    await expect(canvas.getByText('up')).toBeVisible();
  }),
};

export const Disabled: StoryObj<KeyboardProps> = {
  args: { layout: numberKeys, disabled: true },
};
