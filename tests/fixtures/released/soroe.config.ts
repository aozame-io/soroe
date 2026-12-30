// 公開済みの版でも、いまの版でもビルドする（tests/checks/releases.ts）。0.0.1 からある設定だけを書く
export default {
  title: 'Released',
  renderer: 'vanilla',
  stories: ['src/**/*.stories.ts'],
  preview: './preview.ts',
};
