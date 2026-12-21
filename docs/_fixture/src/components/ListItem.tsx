import type { ReactNode } from 'react';

export type ListItemProps = { children?: ReactNode; selected?: boolean };

/** One row of a `List`. */
export function ListItem({ children, selected = false }: ListItemProps) {
  return <li aria-current={selected ? 'true' : undefined}>{children}</li>;
}
