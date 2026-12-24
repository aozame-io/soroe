/** The words of the on-screen keyboard. They are part of `Words` (./words.ts). */
export type KeyboardWords = {
  /** The name of the keyboard. */
  keyboard: string;
  /** The names of the keys that are drawn as an icon. */
  backspace: string;
  enter: string;
  capitals: string;
};

export const enKeyboard: KeyboardWords = {
  keyboard: 'On-screen keyboard',
  backspace: 'Delete',
  enter: 'Enter',
  capitals: 'Capitals',
};

export const jaKeyboard: KeyboardWords = {
  keyboard: '画面のキーボード',
  backspace: '1 文字消す',
  enter: '確定',
  capitals: '大文字',
};

export const zhHansKeyboard: KeyboardWords = {
  keyboard: '屏幕键盘',
  backspace: '删除',
  enter: '确定',
  capitals: '大写',
};
