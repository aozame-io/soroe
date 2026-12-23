/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { DRAWINGS, type DrawingName } from './drawings';

import s from './markdownEditor.module.css';

/** One drawing. The button around it has the name. */
export function EditorIcon({ name }: { name: DrawingName }) {
  return (
    <svg className={s['icon']} viewBox="0 0 16 16" aria-hidden="true">
      <path d={DRAWINGS[name]} />
    </svg>
  );
}
