// Bun のプラグインが束ねるファイルの import に型を付ける（.vue・.svelte）。
// 型チェックは bun check だけで回すので、vue-tsc / svelte-check のような
// 各フレームワーク専用の型チェッカーは使わない。props の型はストーリーの Args で書く。
declare module '*.vue' {
  import type { DefineComponent } from 'vue';

  const component: DefineComponent;
  export default component;
}

declare module '*.svelte' {
  import type { Component } from 'svelte';

  const component: Component<Record<string, unknown>>;
  export default component;
}
