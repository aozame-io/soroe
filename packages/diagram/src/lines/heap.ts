/** Values by their cost, the cheapest first. */
export type Heap<T> = {
  put: (cost: number, value: T) => void;
  take: () => { readonly cost: number; readonly value: T } | undefined;
};

export function heap<T>(): Heap<T> {
  const list: { readonly cost: number; readonly value: T }[] = [];
  const costAt = (i: number): number => list[i]?.cost ?? Infinity;
  const swap = (i: number, j: number): void => {
    const [a, b] = [list[i], list[j]];
    if (a === undefined || b === undefined) return;
    list[i] = b;
    list[j] = a;
  };
  return {
    put(cost, value) {
      list.push({ cost, value });
      for (let i = list.length - 1; i > 0;) {
        const up = (i - 1) >> 1;
        if (costAt(up) <= cost) return;
        swap(i, up);
        i = up;
      }
    },
    take() {
      const [first] = list;
      const last = list.pop();
      if (first === undefined || last === undefined || list.length === 0) return first;
      list[0] = last;
      for (let i = 0; ;) {
        const [left, right] = [2 * i + 1, 2 * i + 2];
        const down = costAt(right) < costAt(left) ? right : left;
        if (costAt(down) >= last.cost) return first;
        swap(i, down);
        i = down;
      }
    },
  };
}
