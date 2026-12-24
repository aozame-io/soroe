/**
 * What the viewer asks of what reads and draws a model. The viewer itself knows nothing of triangles:
 * `three.ts` is this for three.js, and the tests have one that draws nothing.
 */
import type { ModelAvatar } from './avatar';
import type { Camera } from './orbit';
import type { ModelVrm } from './vrm';

/** Where the model is: an address, or the bytes of the file. */
export type ModelSource = string | URL | Uint8Array | ArrayBuffer | Blob;

export type ModelFormat = 'glb' | 'gltf' | 'stl' | 'obj' | 'ply' | '3mf';

/**
 * Why a model could not be shown. `parts`: it needs other files, which are not there. `compressed`: it
 * is packed in a way that needs a decoder. `large`: it asks for more than a page can give. `engine`: three.js could not be loaded, or the browser has
 * no 3D.
 */
export type ModelErrorKind =
  | 'missing'
  | 'network'
  | 'invalid'
  | 'parts'
  | 'compressed'
  | 'large'
  | 'engine'
  | 'unknown';

/** A failure with what the viewer tells about it. `cause` is the error as it was thrown. */
export class ModelError extends Error {
  readonly kind: ModelErrorKind;

  constructor(kind: ModelErrorKind, cause?: unknown) {
    const said = cause instanceof Error ? cause.message : cause;
    super(typeof said === 'string' ? said : kind, { cause });
    this.name = 'ModelError';
    this.kind = kind;
  }
}

/** A place on the model, in the numbers of its file: it stays where it is however the model is turned. */
export type ModelPoint = readonly [x: number, y: number, z: number];

/** What there is to know about a model. */
export type ModelInfo = {
  format: ModelFormat;
  triangles: number;
  /** Corners of the triangles, or the points of a cloud. */
  points: number;
  /** How large it is along x, y and z, in the numbers of its file. */
  size: ModelPoint;
  /** The names of the movements that are in it. */
  animations: readonly string[];
  /** For a VRM: whom it shows, and what it may be used for. */
  avatar?: ModelAvatar | undefined;
  /** The faces that the person in it can make. */
  expressions?: readonly string[] | undefined;
};

/** A file that has arrived. */
export type ModelFile = {
  bytes: Uint8Array<ArrayBuffer>;
  format: ModelFormat;
  /** The address it came from, for the files that a `.gltf` names beside itself. */
  base?: string | undefined;
};

export type ModelOpenOptions = {
  /** Which way is up in the file. */
  up: 'y' | 'z';
  /** The address of a folder with the decoder of Draco. */
  assets: string | undefined;
  /** Gets what brings the person in a VRM to life. */
  vrm?: (() => Promise<ModelVrm>) | undefined;
};

/** A place in the picture, in CSS pixels from its top left. */
export type OnScreen = {
  left: number;
  top: number;
  /** Beside the picture, or behind the camera. */
  isOutside: boolean;
};

/** A model that is open, on its canvas. */
export type ModelScene = {
  info: ModelInfo;
  /** Paints it as the camera sees it. The size is in CSS pixels. */
  draw: (camera: Camera, size: { width: number; height: number; pixelRatio: number }) => void;
  /** The place on the surface under a place in the last picture. */
  pointAt: (left: number, top: number) => ModelPoint | undefined;
  /** Where a place on the model is in the last picture. */
  onScreen: (point: ModelPoint) => OnScreen;
  /** Whether something of the model stands before a place in the last picture. */
  isCovered: (point: ModelPoint) => boolean;
  /** Whether the surface goes through a place, or near by. In a model that moves nobody can say: `true`. */
  isOnModel: (point: ModelPoint) => boolean;
  /** Where a place on the model is for a camera: its `target`. */
  targetOf: (point: ModelPoint) => Camera['target'];
  /** Only the edges of the triangles. */
  setLines: (on: boolean) => void;
  /** Puts the parts where they are at this time of a movement, in seconds. It starts over at its end. */
  pose: (animation: string, seconds: number) => void;
  /** For a person: goes on by so many seconds, with breath, blinks and hair that swings. */
  live?: ((seconds: number) => void) | undefined;
  /** For a person: makes one of the `expressions`, or none. */
  express?: ((name: string | undefined) => void) | undefined;
  /** Gives back what it took of the memory. */
  close: () => void;
};

export type ModelEngine = {
  open: (
    canvas: HTMLCanvasElement,
    file: ModelFile,
    options: ModelOpenOptions,
  ) => Promise<ModelScene>;
};
