import type { ReactNode } from 'react';

export type ListProps = { children?: ReactNode; label?: string };

/** A list of `ListItem` rows. */
export function List({ children, label = 'Items' }: ListProps) {
  return <ul aria-label={label}>{children}</ul>;
}
