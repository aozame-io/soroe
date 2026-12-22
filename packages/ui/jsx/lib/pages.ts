/** The pages to show: the first, the last, and those around the one that is open. `null` is a gap. */
export function pagesToShow(page: number, count: number): (number | null)[] {
  const near = [1, page - 1, page, page + 1, count].filter((n) => n >= 1 && n <= count);
  const pages = [...new Set(near)].toSorted((a, b) => a - b);
  return pages.flatMap((n, i) => {
    const before = pages[i - 1] ?? n - 1;
    // A gap of one page is that page
    if (n - before === 2) return [n - 1, n];
    return n - before > 2 ? [null, n] : [n];
  });
}
