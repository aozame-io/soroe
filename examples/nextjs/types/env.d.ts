// 公開の環境変数（NEXT_PUBLIC_*）に型を付ける。ビルドと dev で文字列に置き換わる
declare namespace NodeJS {
  // oxlint-disable-next-line typescript/consistent-type-definitions -- Node の型に足すには interface の宣言マージしかない
  interface ProcessEnv {
    readonly NEXT_PUBLIC_SITE_NAME?: string;
  }
}
