/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** The views of the Elements panel beside or above each other, as many as there is room for. */
import { type ComponentChildren, useState } from '#preact';
import { Splitter } from '#ui/jsx';

import type { Arrangement, Pane } from './views';

import s from './elements.module.css';

type Titled = { pane: Pane; title: string; content: ComponentChildren };

function Split({ parts, vertical }: { parts: readonly Titled[]; vertical: readonly boolean[] }) {
  const [size, setSize] = useState(100 / Math.max(1, parts.length));
  const [first, ...rest] = parts;
  if (first === undefined) return null;
  const pane = (
    <section class={s['pane']} aria-label={first.title}>
      {first.content}
    </section>
  );
  if (rest.length === 0) return pane;
  return (
    <Splitter
      className={s['split']}
      label={first.title}
      value={size}
      onChange={setSize}
      min={15}
      max={85}
      vertical={vertical[0] ?? false}
      first={pane}
      second={<Split key={rest.length} parts={rest} vertical={vertical.slice(1)} />}
    />
  );
}

const VERTICAL: Record<Arrangement, readonly boolean[]> = {
  columns: [false, false],
  'columns-rows': [false, true],
  rows: [true, true],
  one: [],
};

export function Panes({
  parts,
  arrangement,
}: {
  parts: readonly Titled[];
  arrangement: Arrangement;
}) {
  // Drawn anew for other views, so that the sizes start even
  return (
    <Split
      key={`${arrangement} ${parts.map(({ pane }) => pane).join(' ')}`}
      parts={parts}
      vertical={VERTICAL[arrangement]}
    />
  );
}
