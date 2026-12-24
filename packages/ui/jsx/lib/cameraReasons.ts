/** What is said when there is no camera. */
import type { CameraError } from './camera';
import type { Words } from './words';

export const cameraReasons = (words: Words): Record<CameraError, string> => ({
  denied: words.cameraDenied,
  missing: words.cameraMissing,
  busy: words.cameraBusy,
  unsupported: words.cameraUnsupported,
  failed: words.cameraFailed,
});
