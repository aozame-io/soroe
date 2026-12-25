/** The camera of the device, without anything to see: what `useCamera` stands on. Nothing is sent anywhere. */
import type { PictureType } from './cropPicture';

/** Why there is no camera. Each has its own words, with what to do next. */
export type CameraError = 'denied' | 'missing' | 'busy' | 'unsupported' | 'failed';

/** `front` looks at the person, `back` at what is before them. A computer mostly has one camera, which does for both. */
export type CameraSide = 'front' | 'back';

/** What is asked of the browser. It gives the nearest it has, so nothing here can fail for a size. */
export type CameraAsk = {
  side: CameraSide;
  /** The size of the picture, in pixels, for a device that is held sideways. */
  width: number;
  height: number;
  /** One camera and no other, by the name the browser gave it. */
  deviceId?: string | undefined;
};

/** One picture of the camera. */
export type Photo = {
  /** The file. It says nothing of where it was taken. */
  blob: Blob;
  /** In pixels. */
  width: number;
  height: number;
};

export type PhotoOptions = {
  /** The format: `image/jpeg`. A browser that cannot write it gives a PNG, and the `type` of the blob says so. */
  type?: PictureType | undefined;
  /** From 0 to 1, for WebP and JPEG: 0.92. */
  quality?: number | undefined;
};

/** What a failed `getUserMedia` means for the person. */
export function cameraErrorOf(error: unknown): CameraError {
  const name = error instanceof Error ? error.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'denied';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'missing';
  if (name === 'NotReadableError' || name === 'AbortError') return 'busy';
  return name === 'NotSupportedError' ? 'unsupported' : 'failed';
}

/** Whether this browser, on this page, gives a camera at all. A page without https does not. */
const hasCameras = (): boolean =>
  // oxlint-disable-next-line typescript/no-unnecessary-condition -- https でないページには mediaDevices が無い
  typeof navigator.mediaDevices?.getUserMedia === 'function';

/** Asks for the camera. The browser asks the person the first time. It throws what `cameraErrorOf` reads. */
export function openCamera(ask: CameraAsk): Promise<MediaStream> {
  if (!hasCameras()) {
    return Promise.reject(new DOMException('This page is given no camera.', 'NotSupportedError'));
  }
  const { side, width, height, deviceId } = ask;
  return navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      width: { ideal: width },
      height: { ideal: height },
      ...(deviceId === undefined
        ? { facingMode: { ideal: side === 'front' ? 'user' : 'environment' } }
        : { deviceId: { exact: deviceId } }),
    },
  });
}

/** The light of the camera goes out. */
export function closeCamera(stream: MediaStream | undefined): void {
  (stream?.getTracks() ?? []).forEach((track) => {
    track.stop();
  });
}

/** The names of all cameras. The browser tells them only once one was allowed. */
async function cameraIds(): Promise<string[]> {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter(({ kind }) => kind === 'videoinput').map(({ deviceId }) => deviceId);
  } catch {
    return [];
  }
}

/** What the open camera is and can do. */
export type CameraFacts = {
  side: CameraSide;
  /** What to ask for to get another camera, where there is one. */
  other: Pick<CameraAsk, 'deviceId' | 'side'> | undefined;
  /** Whether it has a light that can stay on. */
  hasLight: boolean;
};

const lightOf = (track: MediaStreamTrack | undefined): boolean => {
  // Firefox had no getCapabilities for long, and the types do not know the light
  // oxlint-disable-next-line typescript/no-unnecessary-condition -- 持たないブラウザーもある
  const can: object = track?.getCapabilities?.() ?? {};
  return 'torch' in can && can.torch === true;
};

export async function factsOf(stream: MediaStream, asked: CameraSide): Promise<CameraFacts> {
  const [track] = stream.getVideoTracks();
  const now = track?.getSettings();
  const ids = await cameraIds();
  const hasLight = lightOf(track);
  const opposite = (side: CameraSide): CameraSide => (side === 'front' ? 'back' : 'front');
  if (now?.facingMode === 'user' || now?.facingMode === 'environment') {
    const side = now.facingMode === 'user' ? 'front' : 'back';
    return { side, hasLight, other: ids.length > 1 ? { side: opposite(side) } : undefined };
  }
  // The cameras of a computer have no side: the next one in the list
  const next = ids[(ids.indexOf(now?.deviceId ?? '') + 1) % Math.max(1, ids.length)];
  const hasOther = ids.length > 1 && next !== undefined && next !== '';
  return { side: asked, hasLight, other: hasOther ? { side: asked, deviceId: next } : undefined };
}

/** Turns the light on or off. False when the camera did not do it. */
export async function setCameraLight(stream: MediaStream, isOn: boolean): Promise<boolean> {
  const light: MediaTrackConstraintSet & { torch: boolean } = { torch: isOn };
  try {
    await stream.getVideoTracks()[0]?.applyConstraints({ advanced: [light] });
    return true;
  } catch {
    return false;
  }
}

/** Puts the picture of the camera into a video, or takes it out. */
export function showIn(video: HTMLVideoElement, stream: MediaStream | null): void {
  // hono/jsx only writes the attribute, which a video that is there already does not read. A browser
  // plays without a press only what is silent
  video.muted = true;
  video.srcObject = stream;
}

/** What a video shows at this moment, as a file. Undefined before it shows anything. */
export async function photoOf(
  video: HTMLVideoElement,
  { type = 'image/jpeg', quality = 0.92 }: PhotoOptions = {},
): Promise<Photo | undefined> {
  const canvas = document.createElement('canvas');
  const { videoWidth: width, videoHeight: height } = video;
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (context === null || width === 0 || height === 0) return undefined;
  context.drawImage(video, 0, 0);
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, type, quality);
  });
  return blob === null ? undefined : { blob, width, height };
}
