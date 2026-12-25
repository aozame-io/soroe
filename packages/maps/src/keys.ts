/** Moving from shape to shape with the arrow keys: to the nearest one in that direction. */
export type Place = { id: string; x: number; y: number };

const DIRECTIONS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

export const isArrow = (key: string): boolean => key in DIRECTIONS;

/**
 * The shape that an arrow key goes to from `from`: among the shapes that lie that way, the nearest,
 * where what lies to the side counts as twice as far. At the edge, there is none.
 */
export function neighborOf(places: readonly Place[], from: string, key: string): string | null {
  const [dx, dy] = DIRECTIONS[key] ?? [0, 0];
  const start = places.find(({ id }) => id === from);
  if (start === undefined || (dx === 0 && dy === 0)) return null;
  const ahead = places.flatMap((place) => {
    const [x, y] = [place.x - start.x, place.y - start.y];
    const [along, aside] = [x * dx + y * dy, Math.abs(x * dy) + Math.abs(y * dx)];
    // Within 45° of the direction
    const isAhead = place.id !== from && along > 0 && aside <= along;
    return isAhead ? [{ id: place.id, cost: along + 2 * aside }] : [];
  });
  return ahead.toSorted((a, b) => a.cost - b.cost)[0]?.id ?? null;
}

/** The next shape, after `from`, whose name starts with what was typed. */
export function typedOf(
  names: readonly { id: string; name: string }[],
  from: string | null,
  typed: string,
): string | null {
  const start = names.findIndex(({ id }) => id === from);
  const wanted = typed.toLocaleLowerCase();
  const order = [...names.slice(start + 1), ...names.slice(0, start + 1)];
  return order.find(({ name }) => name.toLocaleLowerCase().startsWith(wanted))?.id ?? null;
}
