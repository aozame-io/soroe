/**
 * A viewer for 3D models in the look of Soroe UI, for Preact, React and hono/jsx. One source;
 * `build.ts` compiles it for each. three.js reads and draws the models: the app installs `three` beside
 * this package.
 */
export type { ModelAvatar, ModelTerms } from './avatar';
export {
  ModelError,
  type ModelEngine,
  type ModelErrorKind,
  type ModelFile,
  type ModelFormat,
  type ModelInfo,
  type ModelOpenOptions,
  type ModelPoint,
  type ModelScene,
  type ModelSource,
  type OnScreen,
} from './engine';
export { modelFiles } from './modelFiles';
export { ModelStyles, type ModelStylesProps } from './modelStyles';
export { ModelViewer, type ModelViewerProps } from './modelViewer';
export type { Camera as ModelCamera, ModelViewName } from './orbit';
export type { ModelPlace } from './useModelComments';
export type { ModelVrm } from './vrm';
export type { ModelOwnWords, ModelWords } from './words';
