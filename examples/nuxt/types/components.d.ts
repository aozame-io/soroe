// 本物の Nuxt では .nuxt/components.d.ts が作る型。この例で使う分だけ書く
declare module '#components' {
  import type { DefineComponent } from 'vue';

  export const NuxtLink: DefineComponent;
  export const ProductCard: DefineComponent;
}
