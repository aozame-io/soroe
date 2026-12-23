/**
 * 読み上げの試験を回す（`mise run test:sr`）。引数はそのまま Playwright に渡る。
 *
 * Linux の Orca は X の画面とセッションの D-Bus が要る。ブラウザも同じ画面・同じ D-Bus に居ないと Orca から
 * 見えないので、どちらかが無ければ `xvfb-run` と `dbus-run-session` の中で起こす（どちらも test:sr:install が入れる）。
 */
// Windows の Bun では、Playwright が試験の子プロセスを起こせない（パスをパッケージ名として読む）ので、Node で動かす
const bunx = process.platform === 'win32' ? ['bunx'] : ['bunx', '--bun'];
const playwright = [...bunx, 'playwright', 'test', '-c', 'e2e/screenReader'];
const wrap: string[] = [];
if (process.platform === 'linux') {
  if (process.env['DISPLAY'] === undefined) wrap.push('xvfb-run', '--auto-servernum');
  if (process.env['DBUS_SESSION_BUS_ADDRESS'] === undefined) wrap.push('dbus-run-session', '--');
}
const run = Bun.spawn([...wrap, ...playwright, ...process.argv.slice(2)], {
  stdio: ['inherit', 'inherit', 'inherit'],
});
process.exitCode = await run.exited;
