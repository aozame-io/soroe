/** テーマが import する画像。Vite が URL にする */
declare module '*.png' {
  const url: string;
  export default url;
}
