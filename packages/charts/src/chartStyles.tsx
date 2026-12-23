/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { chartStylesText } from './chartStylesText';
import { StyleTag } from './styleTag';

export type ChartStylesProps = {
  /** For a page with a strict Content-Security-Policy: the nonce of its `style-src`. */
  nonce?: string;
};

/**
 * The styles of the charts, for a page that hono/jsx draws on a server without a bundler for CSS: put
 * it once on a page that has charts, as `UiProvider` of `@soroe/ui` does for its own. Everywhere else
 * the charts bring their styles when they are imported, and this draws nothing.
 */
export function ChartStyles({ nonce }: ChartStylesProps) {
  return <StyleTag text={chartStylesText} nonce={nonce} />;
}
