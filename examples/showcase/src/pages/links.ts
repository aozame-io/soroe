/** What a click in the app opens in the catalog: the story of that page, by title and name. */
import { linkTo } from '@soroe/soroe/addons/links';
import { emit } from '@soroe/soroe/preview-api';

import type { Page } from '../lib/pages';
import { taskNumber, type Task } from '../lib/tasks';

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

const openTaskPage = linkTo('Pages/Task', 'Details');
/** One story shows every task: the global `task` says which, also in the address of the catalog. */
export const openTask = (id: Task['id']): void => {
  emit('updateGlobals', { globals: { task: taskNumber(id) } });
  openTaskPage();
};
