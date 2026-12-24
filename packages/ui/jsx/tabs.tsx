/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useLayoutEffect, useRef, type ComponentProps, type ReactNode } from '#jsx';

import { cx } from '../src/dom';
import { onTabKey } from '../src/keys';
import { ariaBool } from './aria';
import { lookOf, type Look } from './look';
import { slideMark } from './motion';

import s from '../src/tabs.module.css';

export type TabListProps = ComponentProps<'div'> & Pick<Look, 'accent'>;

/** The row that holds `Tab`s, for what `Tabs` has no prop for. Name it with `aria-label`. */
export function TabList({ accent, className, style, ...props }: TabListProps) {
  return <div role="tablist" {...props} {...lookOf(s['tabs'], { accent, className, style })} />;
}

export type TabProps = ComponentProps<'button'> & { selected: boolean };

/** One tab. The Tab key goes to the selected one; the arrows, Home and End go to the others. */
export function Tab({ selected, className, ...props }: TabProps) {
  const ref = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const row = ref.current?.closest('[role="tablist"]');
    if (selected && ref.current !== null && row) slideMark(row, ref.current);
  }, [selected]);
  return (
    <button
      ref={ref}
      type="button"
      role="tab"
      aria-selected={ariaBool(selected)}
      tabIndex={selected ? 0 : -1}
      onKeyDown={onTabKey}
      {...props}
      className={cx(s['tab'], selected && s['is-active'], className)}
    />
  );
}

export type TabsProps<Id extends string = string> = Pick<Look, 'accent'> & {
  /** Ties the tabs to their `TabPanel`: the same `id` there as `tabs`. */
  id?: string | undefined;
  /** What the tabs switch, for screen readers. */
  label: string;
  /** A tab with `disabled` is in the row, and can be neither chosen nor reached with the keys. */
  items: readonly { id: Id; title: ReactNode; disabled?: boolean }[];
  selected: Id | undefined;
  onSelect: (id: Id) => void;
  className?: string | undefined;
};

const tabId = (tabs: string, tab: string): string => `${tabs}-tab-${tab}`;
const panelId = (tabs: string): string => `${tabs}-panel`;

/** A row of tabs. Put the view of the selected one in a `TabPanel`. */
export function Tabs<Id extends string>({
  id: own,
  label,
  items,
  selected,
  onSelect,
  accent,
  className,
}: TabsProps<Id>) {
  // With none selected, the Tab key still has to get in
  const entry = items.some(({ id }) => id === selected)
    ? undefined
    : items.find(({ disabled }) => disabled !== true)?.id;
  return (
    <TabList aria-label={label} accent={accent} className={className}>
      {items.map(({ id, title, disabled }) => (
        <Tab
          key={id}
          selected={id === selected}
          disabled={disabled === true}
          onClick={() => onSelect(id)}
          {...(own === undefined ? {} : { id: tabId(own, id) })}
          {...(own === undefined || id !== selected ? {} : { 'aria-controls': panelId(own) })}
          {...(id === entry ? { tabIndex: 0 } : {})}
        >
          {title}
        </Tab>
      ))}
    </TabList>
  );
}

export type TabPanelProps = {
  /** The `id` of the `Tabs`. */
  tabs: string;
  /** The selected tab, which names the view. */
  selected: string;
  children: ReactNode;
};

/** The view of the selected tab. */
export function TabPanel({ tabs, selected, children }: TabPanelProps) {
  return (
    <div role="tabpanel" id={panelId(tabs)} aria-labelledby={tabId(tabs, selected)}>
      {children}
    </div>
  );
}
