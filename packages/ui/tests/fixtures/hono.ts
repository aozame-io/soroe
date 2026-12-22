import { jsx, useState } from 'hono/jsx';
import { hydrateRoot } from 'hono/jsx/dom/client';

import { createPage } from './page';

// The page is typed as a Preact component; here it is compiled for hono/jsx
const Page = createPage(useState) as never;
export const html = (): string => String(jsx(Page, {}));
export const start = (root: HTMLElement): void => {
  hydrateRoot(root, jsx(Page, {}));
};
