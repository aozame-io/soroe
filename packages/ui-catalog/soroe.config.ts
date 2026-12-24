import { defineConfig } from '@soroe/soroe';

/**
 * The JSX components of the design system, drawn with Preact (`mise run dev:ui-jsx`). The site
 * publishes this catalog as `demo/ui/`. The rules for Soroe's own screens are in dom/.
 */
export default defineConfig({
  title: 'Soroe UI',
  renderer: 'preact',
  stories: ['stories/**/*.stories.tsx'],
  // Not docs/ja/ and docs/zh/: the English pages show those
  docs: ['docs/*.mdx'],
  addons: [
    '@soroe/addon-a11y',
    '@soroe/addon-mdx',
    '@soroe/soroe/addons/dark-mode',
    '@soroe/soroe/addons/i18n',
    '@soroe/soroe/addons/pseudo-states',
    '@soroe/soroe/addons/devtools',
  ],
  staticDirs: [
    // What pdf.js needs to read a file whose fonts are not inside it: the PDF viewer's stories point to them
    ...['cmaps', 'standard_fonts'].map((name) => ({
      from: `../../node_modules/pdfjs-dist/${name}`,
      to: `/pdfjs/${name}`,
    })),
    // For the font viewer: Geist, with its weights from 400 to 700
    { from: 'stories/fonts', to: '/fonts' },
  ],
  // The stories paint their own background, light or dark as the UI is
  features: { backgrounds: false },
  storySort: {
    order: [
      'Welcome',
      'Icons',
      'Design system',
      ['All components', 'Tokens'],
      'Examples',
      'Components',
      'Charts',
      'Maps',
      'Markdown',
      'PDF',
      '3D',
      'Office',
      'Diagrams',
    ],
  },
});
