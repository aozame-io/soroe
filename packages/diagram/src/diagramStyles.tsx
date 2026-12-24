/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { diagramStylesText } from './diagramStylesText';
import { StyleTag } from './styleTag';

export type DiagramStylesProps = {
  /** For a page with a strict Content-Security-Policy: the nonce of its `style-src`. */
  nonce?: string;
};

/**
 * The styles of the editor, for a page that hono/jsx draws on a server without a bundler for CSS: put
 * it once on a page that has an editor, as `UiProvider` of `@soroe/ui` does for its own. Everywhere else
 * the editor brings its styles when it is imported, and this draws nothing.
 */
export function DiagramStyles({ nonce }: DiagramStylesProps) {
  return <StyleTag text={diagramStylesText} nonce={nonce} />;
}
