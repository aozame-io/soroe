/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { modelStylesText } from './modelStylesText';
import { StyleTag } from './styleTag';

export type ModelStylesProps = {
  /** For a page with a strict Content-Security-Policy: the nonce of its `style-src`. */
  nonce?: string;
};

/**
 * The styles of the viewer, for a page that hono/jsx draws on a server without a bundler for CSS: put
 * it once on a page that has a viewer, as `UiProvider` of `@soroe/ui` does for its own. Everywhere else
 * the viewer brings its styles when it is imported, and this draws nothing.
 */
export function ModelStyles({ nonce }: ModelStylesProps) {
  return <StyleTag text={modelStylesText} nonce={nonce} />;
}
