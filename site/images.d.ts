/** テーマが import する画像。Vite が URL にする（動画は import.meta.glob で読む） */
declare module '*.png' {
  const url: string;
  export default url;
}
