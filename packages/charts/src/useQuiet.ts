import { useEffect, useRef } from '#jsx';

/**
 * What shows on hover has to go away without moving the pointer (WCAG 1.4.13): Escape puts `quiet` on
 * the element, until the pointer leaves it.
 */
export function useQuiet(quiet: string | undefined) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const figure = ref.current;
    if (figure === null || quiet === undefined) return undefined;
    const hide = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && figure.matches(':hover')) figure.classList.add(quiet);
    };
    const show = (): void => figure.classList.remove(quiet);
    document.addEventListener('keydown', hide);
    figure.addEventListener('pointerleave', show);
    return () => {
      document.removeEventListener('keydown', hide);
      figure.removeEventListener('pointerleave', show);
    };
  }, [quiet]);
  return ref;
}
