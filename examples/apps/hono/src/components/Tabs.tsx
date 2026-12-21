import { useState } from 'hono/jsx';

type Tab = { id: string; label: string; content: string };
export type TabsProps = { tabs: Tab[]; initial?: string; onChange?: (id: string) => void };

export function Tabs({ tabs, initial, onChange }: TabsProps) {
  const [current, setCurrent] = useState(initial ?? tabs[0]?.id);
  const active = tabs.find((t) => t.id === current) ?? tabs[0];
  return (
    <div className="tabs">
      <div className="tabs__list" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            className="tabs__tab"
            aria-selected={String(t.id === active?.id)}
            aria-controls={`panel-${t.id}`}
            onClick={() => {
              setCurrent(t.id);
              onChange?.(t.id);
            }}
          >
            {t.label}
          </button>
        ))}
      </div>
      {active ? (
        <div
          className="tabs__panel"
          role="tabpanel"
          id={`panel-${active.id}`}
          aria-labelledby={`tab-${active.id}`}
        >
          {active.content}
        </div>
      ) : null}
    </div>
  );
}
