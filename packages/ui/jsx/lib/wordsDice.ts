/** The words of Dice. They are part of `Words` (./words.ts). */
export type DiceWords = {
  /** The name of the dice for screen readers. */
  dice: string;
  /** The button. */
  rollDice: string;
  /** In place of the dice, when what was asked for cannot be read. */
  notDice: (text: string) => string;
};

export const enDice: DiceWords = {
  dice: 'Dice',
  rollDice: 'Roll',
  notDice: (text) => `“${text}” cannot be rolled. Write dice as 2d6 + 3.`,
};

export const jaDice: DiceWords = {
  dice: 'ダイス',
  rollDice: '振る',
  notDice: (text) => `「${text}」は振れません。2d6 + 3 のように書いてください。`,
};

export const zhHansDice: DiceWords = {
  dice: '骰子',
  rollDice: '掷骰子',
  notDice: (text) => `无法掷“${text}”。请写成 2d6 + 3 这样的形式。`,
};
