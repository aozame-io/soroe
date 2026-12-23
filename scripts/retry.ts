/**
 * Runs a command with a time limit, and again when it fails or hangs. For the steps of CI that
 * fetch from elsewhere (the OS libraries of a browser): one of them once hung until the job's own
 * 15 minutes were over, before any test had run.
 *
 * usage: bun scripts/retry.ts <seconds> <tries> <command> [args...]
 */
import { spawn } from 'node:child_process';

const [seconds = '', tries = '', ...command] = process.argv.slice(2);
const limit = Number(seconds) * 1000;
const count = Number(tries);
if (!(limit > 0) || !(count > 0) || command.length === 0) {
  console.error('usage: bun scripts/retry.ts <seconds> <tries> <command> [args...]');
  process.exit(2);
}

/** In a process group of its own, so that what the command started (apt-get under sudo) ends with it. */
function attempt(): Promise<number | 'timeout'> {
  const [file = '', ...args] = command;
  const child = spawn(file, args, { stdio: ['ignore', 'inherit', 'inherit'], detached: true });
  let late = false;
  const timer = setTimeout(() => {
    late = true;
    if (child.pid !== undefined) process.kill(-child.pid, 'SIGKILL');
  }, limit);
  return new Promise((resolve) => {
    child.on('error', () => {
      clearTimeout(timer);
      resolve(127);
    });
    child.on('exit', (code) => {
      clearTimeout(timer);
      resolve(late ? 'timeout' : (code ?? 1));
    });
  });
}

let last: number | 'timeout' = 1;
for (let i = 1; i <= count; i += 1) {
  // oxlint-disable-next-line no-await-in-loop -- 1 回ずつ順に試す
  last = await attempt();
  if (last === 0) break;
  const why = last === 'timeout' ? `no end after ${seconds} s` : `exit code ${String(last)}`;
  console.error(`retry: attempt ${String(i)} of ${tries} failed (${why})`);
}
process.exit(last === 0 ? 0 : 1);
