// `bun scripts/projects/nuxtProject.ts` が本物の Nuxt を入れて読む設定。soroe に効いてほしいものを 1 つずつ使う
export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  future: { compatibilityVersion: 4 },
  modules: ['@pinia/nuxt'],
  css: ['~/assets/main.scss'],
  components: [
    { path: '~/components', pathPrefix: false },
    { path: '~/ui', prefix: 'Ui' },
  ],
  imports: { dirs: ['stores'] },
  runtimeConfig: {
    secret: 'do-not-ship',
    public: { api: 'https://api.example.com', from: 'config' },
  },
  appConfig: { theme: { color: 'green' } },
  vite: {
    define: { __RELEASE__: JSON.stringify('r1') },
    css: { preprocessorOptions: { scss: { additionalData: '$brand: rgb(1, 2, 3);' } } },
  },
});
