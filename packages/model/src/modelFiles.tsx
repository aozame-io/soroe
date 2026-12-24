/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { FileViewer } from '#soroe-ui';

import { ModelViewer } from './modelViewer';

import s from './model.module.css';

/**
 * Opens 3D models in a `FilePreview`: `<FilePreview viewers={[modelFiles]} …>`. A `.gltf` opens when
 * everything is inside it: a file that names others is told so.
 */
export const modelFiles: FileViewer = {
  endings: ['glb', 'gltf', 'vrm', 'stl', 'obj', 'ply', '3mf'],
  read: 'bytes',
  maxBytes: 50_000_000,
  view: (bytes, file) => <ModelViewer src={bytes} label={file.name} className={s['fills']} />,
};
