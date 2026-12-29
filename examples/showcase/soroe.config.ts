import { defineConfig } from '@soroe/soroe';
import remarkGfm from 'remark-gfm';

/** Everything Soroe can show in a static build, in one catalog: the first one the website points to. */
export default defineConfig({
  title: 'Soroe showcase',
  renderer: 'react',
  stories: ['src/**/*.stories.tsx'],
  addons: [
    // A panel of this project's own (addons/try-this)
    './addons/try-this',
    '@soroe/addon-a11y',
    // Tables in MDX pages, as with Storybook's docs addon
    {
      name: '@soroe/addon-mdx',
      options: { mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } } },
    },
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
    '@soroe/soroe/addons/pin-notes',
    '@soroe/soroe/addons/draw',
    // Stories as PNG, WebP, SVG or PDF, and the built catalog as a ZIP
    '@soroe/soroe/addons/export',
    // The search window also finds what is near in meaning
    '@soroe/addon-semantic-search',
  ],
  // Not src/docs/ja/ and src/docs/zh/: the English pages show those
  docs: ['src/docs/*.mdx', 'src/components/*.mdx', 'docs/**/*.md'],
  staticDirs: ['public', '../apps/shared/public'],
  // Left out of the sidebar until someone asks for it in the filter next to the component filter
  tags: { experimental: { defaultFilterSelection: 'exclude' } },
  // What to read first, then the parts, the screens made of them, and the samples of checks. The
  // address without a story opens the first entry: the welcome page, with the dashboard on it
  storySort: {
    order: [
      'Guide',
      ['Welcome', 'Everything to try', 'Foundations', '*'],
      'Components',
      ['Button', ['Overview', '*'], '*'],
      'Pages',
      ['Dashboard', ['Default', '*'], 'Tasks', ['Default', '*'], 'Projects', 'Member', '*'],
      'Quality',
    ],
    includeNames: true,
  },
  // Links to stories show a title and a picture in Slack, X and others. Only the website sets the address
  share: {
    url: process.env['CATALOG_URL'],
    pictures: true,
    // For the catalog itself and its docs pages: the picture of the dashboard
    image: 'share/pages-dashboard--default.png',
  },
  // Composition: catalogs of other frameworks in the same sidebar. They sit next to this one on the
  // website; on their own (`soroe dev`) they are not there and are left out.
  refs: {
    vue: { title: 'Vue catalog', url: '../vue', expanded: false },
    svelte: { title: 'Svelte catalog', url: '../svelte', expanded: false },
  },
});
