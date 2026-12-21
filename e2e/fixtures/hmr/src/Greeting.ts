// 部品の役。ストーリーのファイルが meta.component に持つので、書き換えるとストーリーのファイルも読み直されないと画面が古いまま
export const Greeting = ({ name }: { name: string }): string =>
  `<p class="greeting">Hello, ${name}!</p>`;
