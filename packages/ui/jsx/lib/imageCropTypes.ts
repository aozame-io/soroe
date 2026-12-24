/** What `useImageCrop` takes and gives. */
import type { Crop, Point } from './cropMath';
import type { CropOutput, CropSource, PictureError } from './cropPicture';
import type { ImageDecode } from './imageDecode';

export type ImageCropOptions = {
  /** Width by height of the frame: `1`, `16 / 9`. */
  ratio?: number;
  /** How near it can come: `5` shows a part a fifth as wide as at the start. */
  maxZoom?: number;
  /** A larger picture is made smaller before anything else, to this many pixels on its longer side. */
  limit?: number;
  /** Where it starts. Left out, as much of the picture as fits, from its middle. */
  start?: Partial<Crop>;
  /** For a file the browser cannot show, such as HEIC: gets its address and gives the address or the bytes of a picture the browser can. It is asked only after the browser failed. */
  decode?: ImageDecode | undefined;
};

export type ImageCropState = {
  /** `empty` without a picture, then `loading` until it is `ready` or has `failed`. */
  status: 'empty' | 'loading' | 'ready' | 'failed';
  error: PictureError | undefined;
  crop: Crop;
  /** The part of `crop.rotation` on top of the quarter turns, from -45 to 45: what `tiltTo` set. */
  tilt: number;
  /** Width by height of the frame, as it is now. */
  ratio: number;
  maxZoom: number;
  /** The size of the picture that is cut from, in pixels, after it was made smaller. */
  width: number;
  height: number;
  /** There is a step to take back. */
  canUndo: boolean;
  /** It is not as it started. */
  changed: boolean;
  /** The picture is at an address, which may answer another time. A file that `failed` stays as it is. */
  canRetry: boolean;
};

export type ImageCropControls = {
  /** The picture follows by this much of the width of the frame: `moveBy(0.1, 0)` shows more of its left. */
  moveBy: (x: number, y: number) => void;
  /** Times as large, around a point of the frame (from its middle, in widths of the frame). */
  zoomBy: (times: number, at?: Point) => void;
  zoomTo: (zoom: number) => void;
  /** Degrees more, clockwise, around a point of the frame. */
  turnBy: (degrees: number, at?: Point) => void;
  /** A quarter turn: `1` clockwise, `-1` the other way. */
  turn: (quarters: 1 | -1) => void;
  /** The small turn that sets a horizon straight, from -45 to 45, on top of the quarter turns. */
  tiltTo: (degrees: number) => void;
  flip: () => void;
  setRatio: (ratio: number) => void;
  set: (crop: Crop) => void;
  /** A step back. Moves that follow each other closely count as one. */
  undo: () => void;
  /** As it started. This can be taken back too. */
  reset: () => void;
  /** Reads the picture again after it `failed`. */
  retry: () => void;
  /** The new file. Rejects while there is no picture. */
  toBlob: (output?: CropOutput) => Promise<Blob>;
};

export type ImageCropHandle = {
  state: ImageCropState;
  controls: ImageCropControls;
  /** For `ImageCrop`: what it draws from. */
  source: CropSource | undefined;
};
