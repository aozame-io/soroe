import { type ReactNode, useState } from 'react';

export type PanelProps = {
  title: string;
  children?: ReactNode;
};

/** Holds other parts, and counts the clicks on its title (the count must outlive an edit of the screen). */
export function Panel({ title, children }: PanelProps) {
  const [count, setCount] = useState(0);
  return (
    <section
      className="panel"
      style={{ padding: 16, border: '1px solid #d0d4da', borderRadius: 8, font: '14px system-ui' }}
    >
      <button
        type="button"
        onClick={() => {
          setCount(count + 1);
        }}
      >
        {title} {count}
      </button>
      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>{children}</div>
    </section>
  );
}
