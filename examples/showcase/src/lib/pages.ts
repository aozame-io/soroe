/** The pages in the app's menu. */
export const PAGES = ['dashboard', 'tasks', 'projects'] as const;
export type Page = (typeof PAGES)[number];
