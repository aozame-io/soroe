/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ComponentProps, ReactNode } from '#jsx';

import { cx } from '../src/dom';
import { ariaBool } from './aria';

import s from '../src/tabs.module.css';

/** The row that holds `Tab`s, for what `Tabs` has no prop for. Name it with `aria-label`. */
export function TabList({ className, ...props }: ComponentProps<'div'>) {
  return <div role="tablist" {...props} className={cx(s['tabs'], className)} />;
}

export type TabProps = ComponentProps<'button'> & { selected: boolean };

export function Tab({ selected, className, ...props }: TabProps) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={ariaBool(selected)}
      {...props}
      className={cx(s['tab'], selected && s['is-active'], className)}
    />
  );
}

export type TabsProps<Id extends string = string> = {
  /** What the tabs switch, for screen readers. */
  label: string;
  items: readonly { id: Id; title: ReactNode }[];
  selected: Id | undefined;
  onSelect: (id: Id) => void;
  className?: string | undefined;
};

/** A row of tabs. The view of the selected one is the caller's, with `role="tabpanel"`. */
export function Tabs<Id extends string>({
  label,
  items,
  selected,
  onSelect,
  className,
}: TabsProps<Id>) {
  return (
    <TabList aria-label={label} className={className}>
      {items.map(({ id, title }) => (
        <Tab key={id} selected={id === selected} onClick={() => onSelect(id)}>
          {title}
        </Tab>
      ))}
    </TabList>
  );
}
