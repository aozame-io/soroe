/** The points of the scatter stories: pull requests, by their size and by how long they were open. */

/** Looks like chance, from 0 to 1, and is the same on every run. */
const chance = (seed: number): number => Math.abs(Math.sin(seed * 12.9898) * 43_758.5453) % 1;

/** Like many small effects together: most are near 0, few are near -1 or 1. */
const middling = (seed: number): number =>
  (chance(seed) + chance(seed + 0.31) + chance(seed + 0.67)) / 1.5 - 1;

/** `count` pull requests: larger ones are open longer, but not all of them. */
export const pullRequests = (count: number) =>
  Array.from({ length: count }, (_, index) => {
    const size = 1.9 + middling(index + 1) * 1.7;
    const hours = 0.45 * size - 0.1 + middling(index + 5000) * 1.3;
    return {
      id: index + 1,
      name: `#${index + 1}`,
      lines: Math.max(1, Math.round(10 ** size)),
      hours: Number((10 ** hours).toFixed(2)),
      kind: chance(index + 9000) < 0.3 ? 'fix' : 'feature',
    };
  });

export const PULLS = pullRequests(160);
