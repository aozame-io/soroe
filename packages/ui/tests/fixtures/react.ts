import { createElement, useState } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server.browser';

import { createPage } from './page';

// The page is typed as a Preact component; here it is compiled for React
const Page = createPage(useState) as never;
export const html = (): string => renderToString(createElement(Page));
export const start = (root: HTMLElement): void => {
  hydrateRoot(root, createElement(Page));
};
