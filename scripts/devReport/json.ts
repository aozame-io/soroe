/** GitHub や npm の答え（形を決められない JSON）から、値を型つきで取り出す。 */
import { isRecord } from '../../src/guards';

export type Json = Record<string, unknown>;

export const rec = (value: unknown): Json => (isRecord(value) ? value : {});
export const list = (value: unknown): Json[] => (Array.isArray(value) ? value.map(rec) : []);
export const str = (from: Json, key: string): string => {
  const value = from[key];
  return typeof value === 'string' ? value : '';
};
export const num = (from: Json, key: string): number => {
  const value = from[key];
  return typeof value === 'number' ? value : 0;
};
/** ISO 8601 の時刻をミリ秒に。無ければ null */
export const time = (from: Json, key: string): number | null => {
  const at = Date.parse(str(from, key));
  return Number.isNaN(at) ? null : at;
};
