export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.directive('mark', (el) => el.setAttribute('data-marked', ''));
  return { provide: { hello: (name: string) => `Hello ${name}` } };
});
