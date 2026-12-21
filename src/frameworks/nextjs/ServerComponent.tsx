/** Renders an async (server) component on the client: awaits it, then shows what it returned. */
import { useEffect, useState, type ReactNode } from 'react';

import type { Args } from '../../types';

export type AsyncComponent = (props: Args) => Promise<ReactNode>;

type Result = { node: ReactNode } | { error: Error };

export function ServerComponent({ component, props }: { component: AsyncComponent; props: Args }) {
  const [result, setResult] = useState<Result>({ node: null });
  useEffect(() => {
    let live = true;
    const run = async () => {
      try {
        const node = await component(props);
        if (live) setResult({ node });
      } catch (error) {
        if (live) setResult({ error: error instanceof Error ? error : new Error(String(error)) });
      }
    };
    void run();
    return () => {
      live = false;
    };
  }, [component, props]);
  // Thrown during render so the renderer's error boundary shows it like any story error
  if ('error' in result) throw result.error;
  return result.node;
}
