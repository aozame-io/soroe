// From the Vue page of the guide: tsc does not read `.vue` files
declare module '*.vue' {
  import type { DefineComponent } from 'vue';

  const component: DefineComponent;
  export default component;
}
