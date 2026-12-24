/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { mapStylesText } from './mapStylesText';
import { StyleTag } from './styleTag';

export type StreetMapStylesProps = {
  /** For a page with a strict Content-Security-Policy: the nonce of its `style-src`. */
  nonce?: string;
};

/**
 * The styles of the map, for a page that hono/jsx draws on a server without a bundler for CSS: put it
 * once on a page that has a map, as `UiProvider` of `@soroe/ui` does for its own. Everywhere else the
 * map brings its styles when it is imported, and this draws nothing.
 */
export function StreetMapStyles({ nonce }: StreetMapStylesProps) {
  return <StyleTag text={mapStylesText} nonce={nonce} />;
}
