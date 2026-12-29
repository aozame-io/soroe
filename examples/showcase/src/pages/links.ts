/** What a click in the app opens in the catalog: the story of that page, by title and name. */
import { linkTo } from '@soroe/soroe/addons/links';

import type { Page } from '../lib/pages';

export const PAGE_TITLES: Record<Page, string> = {
  dashboard: 'Pages/Dashboard',
  tasks: 'Pages/Tasks',
  projects: 'Pages/Projects',
};

const openStory = linkTo(String, 'Default');

export const openPage = (page: Page): void => {
  openStory(PAGE_TITLES[page]);
};
export const openMember = linkTo('Pages/Member', String);
