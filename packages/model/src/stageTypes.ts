/** What the stage is told, and what it tells: see `stage.ts`. */
import type {
  ModelEngine,
  ModelError,
  ModelErrorKind,
  ModelInfo,
  ModelOpenOptions,
  ModelPoint,
  ModelSource,
} from './engine';
import type { Camera } from './orbit';
import type { Pin } from './pins';

export type StageState = {
  status: 'loading' | 'ready' | 'error';
  error: ModelErrorKind | undefined;
  info: ModelInfo | undefined;
  /** Where the camera came to rest: while it moves this stays as it was. */
  camera: Camera;
  /** The movement that plays. */
  playing: string | undefined;
  /** Whether the person in it breathes and blinks; nothing where there is none. */
  isAlive: boolean | undefined;
};

/** A place on the model that was pressed, and from where it was seen. */
export type Pressed = { point: ModelPoint; camera: Camera };

export type StageOptions = {
  engine: ModelEngine;
  source: ModelSource;
  /** Left out, as programs that write the format have it. */
  up: ModelOpenOptions['up'] | undefined;
  assets: string | undefined;
  /** Left out, the corner, and the front of a person. */
  camera: Camera | undefined;
  vrm: ModelOpenOptions['vrm'];
  onState: (state: StageState) => void;
  onLoad: (info: ModelInfo) => void;
  onError: (error: ModelError) => void;
  /** A place on the model was pressed. The answer: whether that was for something else than looking. */
  onPress: (pressed: Pressed) => boolean;
};

export type Stage = {
  /** Takes the camera there, gliding where motion is welcome. */
  goTo: (camera: Camera) => void;
  turn: (turn: number, tilt: number) => void;
  /** Moves the model in the picture, in parts of its height. */
  move: (x: number, y: number) => void;
  zoom: (factor: number) => void;
  /** Brings a place on the model to the middle of the picture. */
  lookAt: (point: ModelPoint) => void;
  /** Presses what is in the middle of the picture, for the keyboard. */
  pressMiddle: () => void;
  isOnModel: (point: ModelPoint) => boolean;
  /** Elements over the picture that stay at their places on the model. */
  setPins: (pins: readonly Pin[]) => void;
  setLines: (on: boolean) => void;
  /** Plays a movement of the model from where it stopped, or stops it. */
  play: (animation: string | undefined) => void;
  /** Lets the person in it breathe and blink, or stand still. */
  setAlive: (on: boolean) => void;
  express: (name: string | undefined) => void;
  retry: () => void;
  destroy: () => void;
};
