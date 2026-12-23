import { defineConfig } from '@soroe/soroe';

// 画面を組み立てるアドオンの E2E（addonCompose.spec.ts）専用。dev では写し（e2e/.compose/）で立てて、
// 保存が書くファイルでリポジトリを汚さない。
export default defineConfig({
  title: 'Compose fixture',
  renderer: 'react',
  stories: ['src/**/*.stories.tsx'],
  addons: ['@soroe/addon-compose'],
});
