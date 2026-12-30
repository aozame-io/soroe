/** @jsxRuntime automatic */
/** @jsxImportSource react */
/** `next/dynamic`: `React.lazy` + `Suspense`, with the `loading` component as the fallback. */
import { createElement, lazy, Suspense, type ComponentType, type ReactNode } from 'react';

import { isRecord } from '../../../../shared/guards';

type Loaded<P> = ComponentType<P> | { default: ComponentType<P> };
type Options = {
  loading?:
    | ((p: { isLoading: boolean; pastDelay: boolean; error: Error | null }) => ReactNode)
    | undefined;
  ssr?: boolean | undefined;
};

function isModule<P>(m: Loaded<P>): m is { default: ComponentType<P> } {
  return isRecord(m) && 'default' in m;
}

export default function dynamic<P extends object>(
  loader: () => Promise<Loaded<P>>,
  options: Options = {},
): ComponentType<P> {
  const Lazy = lazy(async () => {
    const m = await loader();
    return { default: isModule(m) ? m.default : m };
  });
  const fallback = options.loading?.({ isLoading: true, pastDelay: true, error: null }) ?? null;
  function DynamicComponent(props: P) {
    return <Suspense fallback={fallback}>{createElement(Lazy, props)}</Suspense>;
  }
  return DynamicComponent;
}
