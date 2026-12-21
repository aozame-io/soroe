import { h } from '../dom';

type Tab = { id: string; label: string; content: string };
export type TabsProps = { tabs: Tab[]; initial?: string; onChange?: (id: string) => void };

export function Tabs({ tabs, initial, onChange }: TabsProps) {
  const panel = h('div', { className: 'tabs__panel', role: 'tabpanel' });
  const buttons = tabs.map((t) =>
    h(
      'button',
      {
        type: 'button',
        role: 'tab',
        id: `tab-${t.id}`,
        className: 'tabs__tab',
        'aria-controls': `panel-${t.id}`,
        onclick: () => {
          select(t.id);
          onChange?.(t.id);
        },
      },
      t.label,
    ),
  );
  function select(id: string | undefined) {
    const active = tabs.find((t) => t.id === id) ?? tabs[0];
    buttons.forEach((b, i) => b.setAttribute('aria-selected', String(tabs[i]?.id === active?.id)));
    panel.hidden = active === undefined;
    if (!active) return;
    panel.id = `panel-${active.id}`;
    panel.setAttribute('aria-labelledby', `tab-${active.id}`);
    panel.textContent = active.content;
  }
  select(initial ?? tabs[0]?.id);
  return h(
    'div',
    { className: 'tabs' },
    h('div', { className: 'tabs__list', role: 'tablist' }, buttons),
    panel,
  );
}
