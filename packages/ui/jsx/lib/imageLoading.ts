/** How far an `<img>` got, also where it failed before the page's script ran. */
import { useEffect, useRef, useState } from '#jsx';

type Loading = { src: string; is: 'loading' | 'failed' };

/** Which file is loading or failed, not a flag: another `src` gets its own try. */
export function useLoading(src: string) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [state, setState] = useState<Loading | undefined>(undefined);
  useEffect(() => {
    const ask = async (img: HTMLImageElement): Promise<void> => {
      try {
        await img.decode();
      } catch {
        setState({ src, is: 'failed' });
      }
    };
    const img = imgRef.current;
    if (img === null) return;
    // Only from here on: a page a server wrote shows the picture without client JavaScript
    // Unless it has failed already, before this ran
    if (!img.complete) setState((now) => (now?.src === src ? now : { src, is: 'loading' }));
    // It may have failed before anything listened. A drawing without a size is 0 wide too, so ask
    else if (img.naturalWidth === 0 && typeof img.decode === 'function') void ask(img);
  }, [src]);
  return { imgRef, is: state?.src === src ? state.is : undefined, setState };
}
