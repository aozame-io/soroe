import { createElement, render } from 'preact';
import { useState } from 'preact/hooks';

import { createPage } from './page';

const Page = createPage(useState);
/** Preact renders on the server with another package, which the repository does not have. */
export const html = (): string => '';
export const start = (root: HTMLElement): void => {
  render(createElement(Page, null), root);
};
