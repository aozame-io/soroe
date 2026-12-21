const noColor = process.env['NO_COLOR'];
const tty = process.stdout.isTTY && (noColor === undefined || noColor === '');
const c =
  (code: number) =>
  (s: string): string =>
    tty ? `\u001B[${code}m${s}\u001B[0m` : s;
const bold = c(1);
const dim = c(2);
const red = c(31);
const green = c(32);
const cyan = c(36);
const magenta = c(35);
const tag = magenta('◆ web-catalog');

export const log = {
  bold,
  dim,
  info: (msg: string) => console.log(`${tag} ${msg}`),
  warn: (msg: string) => console.warn(`${tag} ${c(33)('warn')} ${msg}`),
  error: (msg: string) => console.error(`${tag} ${red('error')} ${msg}`),
  ready(url: string, ms: number, stories: number, files: number) {
    console.log(`\n  ${tag} ${dim('ready in')} ${bold(`${ms} ms`)}\n`);
    console.log(`  ${green('➜')}  ${bold('Local:')}   ${cyan(url)}`);
    console.log(`  ${green('➜')}  ${dim(`${stories} stories in ${files} files`)}\n`);
  },
};
