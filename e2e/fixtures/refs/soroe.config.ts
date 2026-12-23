import { defineConfig } from '@soroe/soroe';

// 合成（refs）の E2E（refs.spec.ts）専用。例の vanilla のビルドを、ほかのカタログとして並べる。
// 1 つは届かない場所を指す（読み込めなかった ref の表示を見る）。ポートは e2e/servers.ts の vanilla のビルド。
export default defineConfig({
  title: 'Refs fixture',
  renderer: 'vanilla',
  stories: ['src/**/*.stories.ts'],
  refs: {
    vanilla: { title: 'Vanilla catalog', url: 'http://localhost:6312' },
    gone: { title: 'Gone catalog', url: 'http://localhost:6399' },
  },
});
