/** Names and value shapes shared by the two halves of the pin notes addon. */
export const ADDON_ID = 'soroe/pin-notes';

/** Manager → preview: let the user point at an element. Payload: on or off. */
export const PICK = `${ADDON_ID}/pick`;
/** Preview → manager: what was pointed at, or nothing when the user gave up. Payload: a `Target`. */
export const PICKED = `${ADDON_ID}/picked`;
/** Preview → manager: the story is on screen and can show its pins. Payload: its id. */
export const READY = `${ADDON_ID}/ready`;
/** Manager → preview: the pins of the story, in place of those before. Payload: a `Pin[]`. */
export const SHOW = `${ADDON_ID}/show`;

/** The element a note is about, in words that a person or an AI agent can find it by. */
export type Target = {
  /** Finds the element in the story (./selector.ts). */
  selector: string;
  /** Tag, id and classes: `button.acme-btn`. */
  name: string;
  /** The start of its text. */
  text: string;
  /** The size of the canvas when the note was made. */
  width: number;
  height: number;
};

export type Pin = { number: number; selector: string };
