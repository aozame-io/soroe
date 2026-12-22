/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import { providerStyles } from './providerStyles';

export type UiProviderProps = {
  /** For a page with a strict Content-Security-Policy: the nonce of its `style-src`. */
  nonce?: string;
  /** `false` leaves the styles out, for a page that links `@soroe/ui/styles.css`. */
  styles?: boolean;
  children?: ReactNode;
};

/**
 * Around the whole app, once, inside `<body>`. With hono/jsx on a server it puts the styles on the
 * page. Where a bundler brings the styles with the components, it draws only its children.
 */
export function UiProvider({ nonce, styles = true, children }: UiProviderProps) {
  return (
    <>
      {styles && providerStyles !== '' ? (
        // oxlint-disable-next-line react/no-danger -- the design system's own CSS, put in by the build
        <style nonce={nonce} dangerouslySetInnerHTML={{ __html: providerStyles }} />
      ) : null}
      {children}
    </>
  );
}
