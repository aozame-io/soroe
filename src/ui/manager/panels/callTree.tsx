/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** A call of the Actions tab as a tree that opens level by level (Storybook's inspector). */
import { useMemo, useState } from '#preact';
import { Tree } from '#ui/jsx';

import { callItem, openTo } from './callText';

type Props = {
  name: string;
  args: unknown[];
  /** How many levels are open at first (Storybook's `expandLevel`). */
  open: number;
};

export function CallTree({ name, args, open }: Props) {
  // A logged call does not change: the same items every time, so that the rows are kept
  const items = useMemo(() => [callItem(name, args)], [name, args]);
  const [expanded, setExpanded] = useState(() => items.flatMap((item) => openTo(item, open)));
  return (
    <Tree label={name} items={items} expanded={expanded} onExpand={setExpanded} letters={false} />
  );
}
