/* oxlint-disable react/hook-use-state, react/immutability -- Nuxt の useState（Vue の ref を返す）を React のフックと取り違えている */
import { computed, useState } from '#imports';

export type CartItem = { id: number; name: string; price: number };

/** カートの中身（useState で共有）。Nuxt では import なしで使える */
export function useCart() {
  const items = useState<CartItem[]>('cart', () => []);
  const total = computed(() => items.value.reduce((sum, i) => sum + i.price, 0));
  const add = (item: CartItem) => {
    items.value = [...items.value, item];
  };
  return { items, total, add };
}
