import { defineConfig } from '@soroe/soroe';

// HMR の E2E 専用。試験はこの写し（e2e/.hmr/）のストーリーを書き換えて、画面が追いつくかを見る。
// .soroe/ の言語の設定は managerFirstVisit.spec.ts が使う。
export default defineConfig({
  title: 'HMR fixture',
  renderer: 'vanilla',
  stories: ['src/**/*.stories.ts'],
  addons: ['@soroe/soroe/addons/i18n'],
});
