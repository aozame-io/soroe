/**
 * How a docs page loads React for the project's own doc components. Without
 * `@soroe/soroe/storybook-compat` there is nothing to load: components on the page are mounted by the
 * project's renderer. With it, the plugin puts ./docsReactLoad.ts here, as Storybook's docs pages
 * are React.
 */
export const loadDocsReact: (() => Promise<unknown>) | undefined = undefined;
