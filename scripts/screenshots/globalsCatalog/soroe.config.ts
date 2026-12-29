/** docs/essentials/toolbars-and-globals.md の写真のためのカタログ。ストーリーは実アプリ風の例のものを読む。 */
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  title: 'Shop Admin (React)',
  renderer: 'react',
  stories: [
    '../../../examples/apps/react/src/components/{Button,OrdersTable,StatusBadge}.stories.tsx',
  ],
});
