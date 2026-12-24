import { createContext, useLayoutEffect, useMemo, useRef, useState } from '#jsx';

import { dragArea, type DragArea, type DragOptions } from '../../drag/index';
import { motionMs } from '../motion';
import { useWords } from './context';

/** What a component gives: the rest comes from the provider. */
export type DragAreaOptions = Omit<DragOptions, 'say' | 'duration' | 'words'> & {
  words?: DragOptions['words'];
};
/** What a handle can ask of the area that it is in. */
export type DragActions = Pick<DragArea, 'choices' | 'move'>;

const NOTHING: DragActions = {
  choices: () => ({ previous: false, next: false, inRows: false, others: [] }),
  move: () => false,
};
export const DragContext = /* @__PURE__ */ createContext<DragActions>(NOTHING);

/**
 * Makes the element a drag area (../../drag) with the words and the motion of Soroe UI. `said` is for
 * an element with `role="status"`, and `say` for what else a component has to say there.
 */
export function useDragArea(
  ref: { readonly current: HTMLElement | null },
  options: DragAreaOptions,
): { area: DragActions; said: string; say: (text: string) => void } {
  const words = useWords();
  const [said, setSaid] = useState('');
  const areaRef = useRef<DragArea | undefined>(undefined);
  const optionsRef = useRef<DragOptions>({});
  // As drawn last: the area asks for them when something happens
  useLayoutEffect(() => {
    optionsRef.current = { words, ...options };
  });
  // Not `useEffect`: a press may come before that has run
  useLayoutEffect(() => {
    const el = ref.current;
    if (el === null) return undefined;
    const area = dragArea(el, () => ({
      ...optionsRef.current,
      say: setSaid,
      duration: () => motionMs(el, 'slow'),
    }));
    areaRef.current = area;
    return () => {
      areaRef.current = undefined;
      area.stop();
    };
  }, [ref]);
  const area = useMemo<DragActions>(
    () => ({
      choices: (id) => (areaRef.current ?? NOTHING).choices(id),
      move: (id, step) => areaRef.current?.move(id, step) ?? false,
    }),
    [],
  );
  return { area, said, say: setSaid };
}
