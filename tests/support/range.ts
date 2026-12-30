/** `from` 以上 `to` 未満の数を順に並べる。試験で同じことを何回か繰り返すときに、for の代わりに使う */
export const range = (from: number, to: number, step = 1): number[] =>
  Array.from({ length: Math.max(0, Math.ceil((to - from) / step)) }, (_, i) => from + i * step);
