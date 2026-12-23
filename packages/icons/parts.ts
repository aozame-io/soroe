/**
 * The paths of a drawing as the components write them (src/svg.ts): the shapes, up to the last `Z`,
 * can be filled; the lines after it never are.
 */
export function parts(d: string): { shapes: string; lines: string } {
  const end = d.lastIndexOf('Z') + 1;
  return { shapes: d.slice(0, end), lines: d.slice(end) };
}
