/** 録画（@aozame/dev-tools/film）に渡す ffmpeg を探す。videos.ts と scripts/media/demo.ts が使う。 */
import { resolve } from 'node:path';

/** PATH の ffmpeg。無ければ、読み上げの試験（@guidepup）と一緒に node_modules に入るもの */
export async function findFfmpeg(): Promise<string> {
  const bundled = resolve(import.meta.dir, '../../../node_modules/ffmpeg-static/ffmpeg');
  const found = Bun.which('ffmpeg') ?? ((await Bun.file(bundled).exists()) ? bundled : undefined);
  if (found === undefined) throw new Error('ffmpeg が無い（macOS なら brew install ffmpeg）');
  return found;
}
