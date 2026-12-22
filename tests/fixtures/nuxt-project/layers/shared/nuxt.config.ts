export default defineNuxtConfig({
  srcDir: 'app', // Nuxt 3 ではレイヤーごとに要る
  runtimeConfig: { public: { layer: 'yes' } },
});
