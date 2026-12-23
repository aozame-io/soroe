import { defineConfig } from '@soroe/soroe';

/** Everything Soroe can show in a static build, in one catalog: the first one the website points to. */
export default defineConfig({
  title: 'Soroe showcase',
  renderer: 'react',
  stories: ['src/**/*.stories.tsx'],
  addons: [
    // A panel of this project's own (addons/try-this)
    './addons/try-this',
    // Another one, which keeps the toolbar short (addons/tools)
    './addons/tools',
    '@soroe/addon-a11y',
    '@soroe/addon-mdx',
    '@soroe/addon-flow',
    // Screens put together from the stories (src/pages/*.screen.json)
    '@soroe/addon-compose',
    '@soroe/soroe/addons/themes',
    '@soroe/soroe/addons/dark-mode',
    '@soroe/soroe/addons/react-i18next',
    '@soroe/soroe/addons/pseudo-states',
    '@soroe/soroe/addons/devtools',
    '@soroe/soroe/addons/tag-badges',
    '@soroe/soroe/addons/design',
    '@soroe/soroe/addons/links',
    '@soroe/soroe/addons/react-router',
    '@soroe/soroe/addons/msw',
  ],
  staticDirs: ['public', '../apps/shared/public'],
  // The address without a story opens the first entry: the dashboard
  storySort: {
    order: [
      'Pages',
      ['Dashboard', ['Default', '*'], '*'],
      'Components',
      ['Button', ['Overview', '*'], '*'],
      'Quality',
      'Guide',
      ['Welcome', '*'],
    ],
    includeNames: true,
  },
  // Composition: catalogs of other frameworks in the same sidebar. They sit next to this one on the
  // website; on their own (`soroe dev`) they are not there and are left out.
  refs: {
    vue: { title: 'Vue catalog', url: '../vue', expanded: false },
    svelte: { title: 'Svelte catalog', url: '../svelte', expanded: false },
  },
});
