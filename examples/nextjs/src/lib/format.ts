/** `1234.5` → `¥1,235`（円は小数を持たない） */
export function formatPrice(yen: number): string {
  return new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(yen);
}
