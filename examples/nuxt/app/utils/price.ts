/** `1800` → `¥1,800` */
export function formatYen(yen: number): string {
  return new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(yen);
}
