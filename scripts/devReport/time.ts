/** 時刻の書き方と、グラフの区切り（1 時間・1 日・1 週間）。時刻はどれも、1970 年からのミリ秒。 */

export type Bucket = 'hour' | 'day' | 'week';
export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;
export const BUCKET_MS: Record<Bucket, number> = { hour: HOUR, day: DAY, week: 7 * DAY };
export const BUCKET_LABEL: Record<Bucket, string> = { hour: '1時間', day: '1日', week: '1週間' };
/** 「直近」と「その前」を比べる幅 */
export const WINDOW_MS: Record<Bucket, number> = { hour: DAY, day: 7 * DAY, week: 28 * DAY };
export const WINDOW_LABEL: Record<Bucket, string> = { hour: '24時間', day: '7日', week: '28日' };

/** tz（UTC からのずれ。時間）の土地の時刻で、ISO 8601 に書く */
export function stamp(at: number, tz: number): string {
  const abs = Math.abs(tz);
  const hh = String(Math.floor(abs)).padStart(2, '0');
  const mm = String(Math.round((abs % 1) * 60)).padStart(2, '0');
  const local = new Date(at + tz * HOUR).toISOString().slice(0, 19);
  return `${local}${tz < 0 ? '-' : '+'}${hh}:${mm}`;
}

/** その時刻が入る区切りの始まり（tz の土地の時刻で、時・日・月曜に切る） */
export function floor(at: number, bucket: Bucket, tz: number): number {
  const unit = bucket === 'hour' ? HOUR : DAY;
  const start = Math.floor((at + tz * HOUR) / unit) * unit;
  const monday = bucket === 'week' ? ((new Date(start).getUTCDay() + 6) % 7) * DAY : 0;
  return start - monday - tz * HOUR;
}

/** 2 つの時刻の間の分（小数 1 桁） */
export const minutes = (from: number, to: number): number => Math.round((to - from) / 6000) / 10;

/** 期間の長さから、グラフの区切りを決める。7 日までは時間、120 日までは日 */
export function pickBucket(from: number, to: number): Bucket {
  const days = (to - from) / DAY;
  if (days <= 7) return 'hour';
  return days <= 120 ? 'day' : 'week';
}

/** グラフの軸に書く短い時刻（12/23 14時、12/23） */
export function short(at: number, bucket: Bucket, tz: number): string {
  const iso = stamp(at, tz);
  const day = iso.slice(5, 10).replace('-', '/');
  return bucket === 'hour' ? `${day} ${iso.slice(11, 13)}時` : day;
}
