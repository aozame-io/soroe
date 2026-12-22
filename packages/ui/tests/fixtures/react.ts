import { createElement, useState } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server.browser';

import { createPage } from './page';

const Page = createPage(useState);
export const html = (): string => renderToString(createElement(Page));
export const start = (root: HTMLElement): void => {
  hydrateRoot(root, createElement(Page));
};
