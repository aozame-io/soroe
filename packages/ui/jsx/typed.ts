/** Letters typed one after the other are one word, until there is a pause. */
export function createTyped(pause = 700): { add: (letter: string) => string } {
  let word = '';
  let last = 0;
  return {
    add(letter) {
      const now = Date.now();
      const isNew = now - last > pause || word === letter; // the same letter again: the next one
      word = isNew ? letter : word + letter;
      last = now;
      return word;
    },
  };
}
