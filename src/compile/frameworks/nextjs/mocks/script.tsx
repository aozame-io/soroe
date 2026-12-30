/** `next/script`: loads the script once per `src` (or runs the inline one) after the story mounts. */
import { useEffect, type ReactNode, type ScriptHTMLAttributes } from 'react';

export type ScriptProps = Omit<ScriptHTMLAttributes<HTMLScriptElement>, 'onLoad' | 'onError'> & {
  strategy?: 'beforeInteractive' | 'afterInteractive' | 'lazyOnload' | 'worker' | undefined;
  onLoad?: (() => void) | undefined;
  onReady?: (() => void) | undefined;
  onError?: ((e: unknown) => void) | undefined;
  children?: string | undefined;
};

const loaded = new Set<string>();

export default function Script(props: ScriptProps): ReactNode {
  const { src, id, children, onLoad, onReady, onError } = props;
  useEffect(() => {
    const key = src ?? id ?? children ?? '';
    if (loaded.has(key)) {
      onReady?.();
      return;
    }
    loaded.add(key);
    const el = document.createElement('script');
    if (src === undefined) el.textContent = children ?? '';
    else el.src = src;
    if (id !== undefined) el.id = id;
    el.addEventListener('load', () => {
      onLoad?.();
      onReady?.();
    });
    el.addEventListener('error', (e) => onError?.(e));
    document.body.append(el);
  }, [src, id, children, onLoad, onReady, onError]);
  return null;
}
