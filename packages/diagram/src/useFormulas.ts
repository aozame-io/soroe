/** Loads what draws the formulas, with the first page that has some. */
import { useEffect, useRef } from '#jsx';

import type { Formulas } from './draw/formulas';
import type { Stage } from './editor/stage';

export function useFormulas(
  stage: Stage | undefined,
  load: (() => Promise<Formulas>) | undefined,
  onFailed: () => void,
): void {
  const isAsked = stage?.editor.diagram().pages.some((page) => page.math === true) ?? false;
  // Functions of the app are others at each rendering: only the newest is asked, and once
  const latestRef = useRef({ load, onFailed });
  useEffect(() => {
    latestRef.current = { load, onFailed };
  });
  const canLoad = load !== undefined;
  useEffect(() => {
    if (stage === undefined || !canLoad || !isAsked) return undefined;
    let isGone = false;
    const start = async (): Promise<void> => {
      try {
        const formulas = await latestRef.current.load?.();
        if (!isGone) stage.editor.setFormulas(formulas);
      } catch {
        if (!isGone) latestRef.current.onFailed();
      }
    };
    void start();
    return () => {
      isGone = true;
    };
  }, [stage, isAsked, canLoad]);
}
