/** 聞いた文に意味の近い節を、1 ページに 1 つずつ選ぶ */
import type { ShownSection } from './files';

const pageOf = ({ path }: ShownSection): string => path.replace(/#.*$/u, '');

/** `vectors` は節 × `asked.length` の並び（site/search/build.ts） */
export function nearest(
  asked: Float32Array,
  vectors: Int8Array,
  sections: readonly ShownSection[],
  count: number,
): ShownSection[] {
  const size = asked.length;
  const ranked = sections
    .map((section, row) => ({
      section,
      near: asked.reduce((sum, value, i) => sum + value * (vectors[row * size + i] ?? 0), 0),
    }))
    .toSorted((a, b) => b.near - a.near)
    .map(({ section }) => section);
  const pages = new Map<string, ShownSection>();
  ranked.forEach((section) => {
    const page = pageOf(section);
    if (!pages.has(page)) pages.set(page, section);
  });
  return [...pages.values()].slice(0, count);
}
