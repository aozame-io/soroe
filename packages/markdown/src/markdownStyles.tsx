/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { markdownStylesText } from './markdownStylesText';
import { StyleTag } from './styleTag';

export type MarkdownStylesProps = {
  /** For a page with a strict Content-Security-Policy: the nonce of its `style-src`. */
  nonce?: string;
};

/**
 * The styles of the Markdown parts, for a page that hono/jsx draws on a server without a bundler for
 * CSS: put it once on a page that shows Markdown, as `UiProvider` of `@soroe/ui` does for its own.
 * Everywhere else the parts bring their styles when they are imported, and this draws nothing.
 */
export function MarkdownStyles({ nonce }: MarkdownStylesProps) {
  return <StyleTag text={markdownStylesText} nonce={nonce} />;
}
