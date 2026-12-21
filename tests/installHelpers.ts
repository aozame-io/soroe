/** tests/install.ts の道具: 失敗の止め方と、bun を外した PATH。 */
/* oxlint-disable no-await-in-loop -- PATH のディレクトリを前から順に見る（順序が PATH の意味） */
import { access, mkdir, symlink } from 'node:fs/promises';
import { delimiter, join } from 'node:path';

/** 試験の失敗。メッセージを出して止める */
export class InstallCheckError extends Error {
  override name = 'InstallCheckError';
}

export function fail(message: string): never {
  throw new InstallCheckError(message);
}

export function assertIncludes(text: string, needle: string, where: string): void {
  if (!text.includes(needle)) fail(`${where} に「${needle}」がありません`);
}

/** ファイルでもディレクトリでも、あれば true */
export async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

/**
 * bun の無い PATH を作る。node と npm / npx は使いたいが、同じディレクトリに bun が居ることがある（mise や npm -g）。
 * 要るものだけを <work>/tools に張って、bun の居るディレクトリは PATH から外す。
 */
export async function bunlessPath(work: string): Promise<string> {
  const tools = join(work, 'tools');
  await mkdir(tools, { recursive: true });
  for (const cmd of ['node', 'npm', 'npx']) {
    const found = Bun.which(cmd);
    if (found === null) fail(`${cmd} が PATH にありません`);
    await symlink(found, join(tools, cmd));
  }
  const dirs = [tools];
  for (const dir of (process.env['PATH'] ?? '').split(delimiter)) {
    if (dir === '' || (await exists(join(dir, 'bun'))) || (await exists(join(dir, 'bun.exe'))))
      continue;
    dirs.push(dir);
  }
  const path = dirs.join(delimiter);
  const leaked = Bun.which('bun', { PATH: path });
  if (leaked !== null) fail(`bun を PATH から外せませんでした: ${leaked}`);
  return path;
}
