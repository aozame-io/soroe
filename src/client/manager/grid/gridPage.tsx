/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** The grid page (./grid.ts): components side by side, each a link to its story. */
import { useEffect, useRef } from '#preact';
import { Empty, Select, SegmentedControl } from '#ui/jsx';

import { t } from '../../i18n';
import type { GridOf, GridSection } from './gridEntries';

import s from './componentGrid.module.css';

export type GridSize = 's' | 'm' | 'l';

export type GridPageProps = {
  sections: readonly GridSection[];
  of: GridOf;
  size: GridSize;
  /** The groups to choose from, and the chosen one (`''`: all). */
  groups: readonly string[];
  group: string;
  onOf: (of: GridOf) => void;
  onSize: (size: GridSize) => void;
  onGroup: (group: string) => void;
  onOpen: (id: string) => void;
  /** The cells (`[data-story]`) are there, or others than before: their previews go into `layer`. */
  onCells: (cells: HTMLElement[], layer: HTMLElement) => void;
  onLeave: () => void;
};

const spaced = (path: string): string => path.split('/').join(' / ');

function Cells({ section, onOpen }: { section: GridSection; onOpen: (id: string) => void }) {
  return (
    <ul class={s['grid-cells']}>
      {section.cells.map(({ id, name, label }) => (
        <li key={id} class={s['grid-cell']}>
          <div class={s['grid-picture']} data-story={id} />
          {/* oxlint-disable-next-line react/forbid-elements -- セル全体を押せるようにするリンクで、文字のリンクの見た目は要らない */}
          <a
            class={s['grid-name']}
            href={`?path=/story/${id}`}
            title={label}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey) return;
              e.preventDefault();
              onOpen(id);
            }}
          >
            {name}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function GridPage(p: GridPageProps) {
  const { sections, of, size, groups, group, onOpen, onCells, onLeave } = p;
  const list = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  useEffect(() => onLeave, [onLeave]);
  useEffect(() => {
    if (list.current === null || layer.current === null) return;
    onCells([...list.current.querySelectorAll<HTMLElement>('[data-story]')], layer.current);
  }, [sections, size, onCells]);
  const n = sections.reduce((sum, { cells }) => sum + cells.length, 0);
  return (
    <div class={s['grid']} data-size={size}>
      <header class={s['grid-head']}>
        <h1>{t(of === 'components' ? 'All components' : 'All stories')}</h1>
        <span class={s['grid-count']}>{n}</span>
        <span class={s['grid-choices']}>
          {groups.length < 2 ? null : (
            <Select
              aria-label={t('Group')}
              value={group}
              onChange={(e) => p.onGroup(e.currentTarget.value)}
            >
              <option value="">{t('All groups')}</option>
              {groups.map((path) => (
                <option key={path} value={path}>
                  {spaced(path)}
                </option>
              ))}
            </Select>
          )}
          <SegmentedControl
            label={t('Show')}
            items={[
              { id: 'components', title: t('Components') },
              { id: 'stories', title: t('Stories') },
            ]}
            selected={of}
            onSelect={p.onOf}
          />
          <SegmentedControl
            label={t('Size')}
            items={[
              { id: 's', title: t('Small') },
              { id: 'm', title: t('Medium') },
              { id: 'l', title: t('Large') },
            ]}
            selected={size}
            onSelect={p.onSize}
          />
        </span>
      </header>
      {n === 0 ? <Empty>{t('No stories to show. Check the filters of the sidebar.')}</Empty> : null}
      <div class={s['grid-body']}>
        <div ref={list}>
          {sections.map((section) => (
            <section key={section.title} class={s['grid-section']}>
              {section.title === '' ? null : <h2>{spaced(section.title)}</h2>}
              <Cells section={section} onOpen={onOpen} />
            </section>
          ))}
        </div>
        <div ref={layer} class={s['grid-layer']} aria-hidden="true" inert />
      </div>
    </div>
  );
}
