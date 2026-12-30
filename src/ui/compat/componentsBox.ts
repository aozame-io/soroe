/**
 * The boxes of `storybook/internal/components` (compat mode): bars, tabs and the empty state. An
 * addon's doc blocks use them on docs pages too, where the UI's stylesheet is not loaded, so they
 * carry their own styles.
 */
import {
  Children,
  createElement,
  useState,
  type ComponentType,
  type CSSProperties,
  type ReactNode,
} from 'react';

import { jsx, type Theme } from './styled';

import s from './compat.module.css';

export type WithChildren = { children?: ReactNode | undefined };
/** Styles from `styled(X)` or emotion's `css` prop arrive as a class. */
export type Styled = { className?: string | undefined; style?: CSSProperties | undefined };
const themed = (theme: Theme, name: string): string => String(theme[name]);
const line = (theme: Theme): string => `1px solid ${themed(theme, 'appBorderColor')}`;

export function ScrollArea({
  children,
}: WithChildren & { vertical?: boolean | undefined; horizontal?: boolean | undefined }) {
  return createElement('div', { className: s['scroll'] }, children);
}

/** The first child is the title, a second one the description below it. */
export function Placeholder({ children, className, style }: WithChildren & Styled): ReactNode {
  const [title, description] = Children.toArray(children);
  return jsx(
    'div',
    {
      css: (t: Theme) => ({ padding: 24, textAlign: 'center', color: themed(t, 'textMutedColor') }),
      className,
      style,
    },
    description === undefined ? title : createElement('strong', null, title),
    description === undefined ? null : createElement('div', null, description),
  );
}

export type BarProps = WithChildren &
  Styled & {
    border?: boolean | undefined;
    innerStyle?: CSSProperties | undefined;
    backgroundColor?: string | undefined;
  };

export function Bar(p: BarProps): ReactNode {
  return jsx(
    'div',
    {
      css: (t: Theme) => [
        { display: 'flex', gap: 8, alignItems: 'center' },
        p.border === true && {
          flex: 'none',
          minHeight: 40,
          padding: '0 10px',
          borderBottom: line(t),
        },
      ],
      className: p.className,
      style: { background: p.backgroundColor, ...p.innerStyle, ...p.style },
    },
    p.children,
  );
}

export type ActionItem = {
  title: ReactNode;
  onClick?: ((event: unknown) => void) | undefined;
  ariaLabel?: string | undefined;
  className?: string | undefined;
  disabled?: boolean | undefined;
};

/** Buttons at the bottom right of the box around them (as on a docs code block). */
export function ActionBar({
  actionItems,
  className,
  style,
}: Styled & { actionItems: ActionItem[] }): ReactNode {
  return jsx(
    'div',
    {
      css: { position: 'absolute', right: 0, bottom: 0, zIndex: 1, display: 'flex' },
      className,
      style,
    },
    actionItems.map((item, i) =>
      jsx(
        'button',
        {
          key: String(i),
          type: 'button',
          css: (t: Theme) => ({
            padding: '4px 10px',
            color: themed(t, 'barTextColor'),
            cursor: 'pointer',
            background: themed(t, 'barBg'),
            border: 0,
            borderTop: line(t),
            borderLeft: line(t),
            '&:hover': { color: themed(t, 'barHoverColor') },
          }),
          className: item.className,
          'aria-label': item.ariaLabel,
          disabled: item.disabled,
          onClick: item.onClick,
        },
        item.title,
      ),
    ),
  );
}

type TabContent = ReactNode | ComponentType;

export type TabProps = {
  id: string;
  title: TabContent;
  children?: TabContent | undefined;
  'aria-label'?: string | undefined;
  isDisabled?: boolean | undefined;
};

export type TabsViewProps = Styled & {
  tabs: TabProps[];
  selected?: string | undefined;
  defaultSelected?: string | undefined;
  onSelectionChange?: ((id: string) => void) | undefined;
  tools?: ReactNode | undefined;
  showToolsWhenEmpty?: boolean | undefined;
  emptyState?: ReactNode | undefined;
  backgroundColor?: string | undefined;
  barInnerStyle?: CSSProperties | undefined;
  panelProps?: { renderAllChildren?: boolean; hasScrollbar?: boolean } | undefined;
};

const content = (c: TabContent): ReactNode => (typeof c === 'function' ? createElement(c) : c);

function tabPanel(p: TabsViewProps, tab: TabProps, selected: boolean): ReactNode {
  const inner = content(tab.children);
  return createElement(
    'div',
    {
      key: tab.id,
      role: 'tabpanel',
      'aria-label': tab['aria-label'] ?? (typeof tab.title === 'string' ? tab.title : undefined),
      style: { flex: 1, minHeight: 0 },
      hidden: !selected,
    },
    p.panelProps?.hasScrollbar === false ? inner : createElement(ScrollArea, null, inner),
  );
}

/** Tabs with their panels. `selected` makes the parent keep the state. */
export function TabsView(p: TabsViewProps): ReactNode {
  const [own, setOwn] = useState(p.defaultSelected);
  const selected = p.selected ?? own ?? p.tabs.find((t) => t.isDisabled !== true)?.id;
  const empty = p.emptyState ?? createElement(Placeholder, null, 'Nothing found');
  if (p.tabs.length === 0 && p.showToolsWhenEmpty !== true) return empty;
  const select = (id: string): void => {
    setOwn(id);
    p.onSelectionChange?.(id);
  };
  const list = jsx(
    'div',
    { css: { display: 'flex', gap: 2, overflowX: 'auto' }, role: 'tablist' },
    p.tabs.map((t) =>
      jsx(
        'button',
        {
          key: t.id,
          css: (theme: Theme) => ({
            padding: '10px 10px 8px',
            color: themed(theme, t.id === selected ? 'barSelectedColor' : 'barTextColor'),
            fontWeight: 600,
            whiteSpace: 'nowrap',
            cursor: 'pointer',
            background: 'none',
            border: 0,
            borderBottom: `2px solid ${t.id === selected ? 'currentColor' : 'transparent'}`,
          }),
          type: 'button',
          role: 'tab',
          'aria-selected': t.id === selected,
          'aria-label': t['aria-label'],
          disabled: t.isDisabled,
          onClick: () => {
            select(t.id);
          },
        },
        content(t.title),
      ),
    ),
  );
  const shown = p.tabs.filter((t) => p.panelProps?.renderAllChildren === true || t.id === selected);
  return jsx(
    'div',
    {
      css: { display: 'flex', flexDirection: 'column', height: '100%' },
      className: p.className,
      style: p.style,
    },
    createElement(
      Bar,
      { border: true, backgroundColor: p.backgroundColor, innerStyle: p.barInnerStyle },
      list,
      p.tools,
    ),
    p.tabs.length === 0 ? empty : shown.map((t) => tabPanel(p, t, t.id === selected)),
  );
}
