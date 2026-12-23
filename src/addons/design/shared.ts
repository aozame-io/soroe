/** Names and value shapes shared by the two halves of the design addon. */
export const ADDON_ID = 'storybook/design';
export const PARAM_KEY = 'design';

/** Preview → manager: the story is on screen. */
export const READY = `${ADDON_ID}/ready`;
/** Manager → preview: the design to lay over the story, or nothing. Payload: an `Overlay`. */
export const OVERLAY = `${ADDON_ID}/overlay`;

export type Overlay = {
  /** Absolute address of the image. */
  src: string;
  /** Pixels of the image per CSS pixel: 2 for an image exported at 2x. */
  scale: number;
  /** From 0 to 1. */
  opacity: number;
  /** Shows only what differs: the same colors turn black. */
  difference: boolean;
  /** Moves it from the corner of the component, in CSS pixels. */
  x: number;
  y: number;
};
