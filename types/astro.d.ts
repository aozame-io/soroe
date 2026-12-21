// .astro の import に型を付ける。ブラウザ側では @soroe/soroe/astro/plugin が差し替える小さな目印になり、
// 描画はサーバー（Astro の Container API）がする。props の型はストーリーの args で書く。
declare module '*.astro' {
  const component: { readonly name: string };
  export default component;
}
