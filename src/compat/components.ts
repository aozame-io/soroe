/**
 * `storybook/internal/components` for React addons (compat mode): the common building blocks,
 * drawn with the catalog UI's own classes so they look like the built-in tools. Only the props
 * listed in docs/addons/storybook-addons.md are supported; the rest are ignored.
 */
import { createElement, useState, type CSSProperties, type ReactNode } from 'react';

import { keepFocus, toggleSelectList } from '../client/manager/toolSelect';
import type { Styled, WithChildren } from './componentsBox';

export { ActionBar, Bar, Placeholder, ScrollArea, TabsView } from './componentsBox';
export type { ActionItem, BarProps, TabProps, TabsViewProps } from './componentsBox';

type Click = { onClick?: ((event: unknown) => void) | undefined };

const cls = (...names: (string | false | undefined)[]): string =>
  names.filter((n) => typeof n === 'string' && n !== '').join(' ');

export type ButtonProps = WithChildren &
  Click & {
    ariaLabel?: string | false | undefined;
    tooltip?: string | undefined;
    title?: string | undefined;
    variant?: 'solid' | 'outline' | 'ghost' | undefined;
    active?: boolean | undefined;
    disabled?: boolean | undefined;
    className?: string | undefined;
    style?: CSSProperties | undefined;
  };

function label(p: ButtonProps): string | undefined {
  if (typeof p.ariaLabel === 'string') return p.ariaLabel;
  return p.tooltip ?? p.title;
}

export function Button(p: ButtonProps): ReactNode {
  const ghost = p.variant === undefined || p.variant === 'ghost';
  return createElement(
    'button',
    {
      type: 'button',
      className: cls(
        ghost ? 'soroe-tool' : 'soroe-btn',
        p.active === true && 'is-active',
        p.className,
      ),
      title: p.tooltip ?? p.title,
      'aria-label': label(p),
      'aria-pressed': p.active,
      disabled: p.disabled,
      onClick: p.onClick,
      style: p.style,
    },
    p.children,
  );
}

/** Storybook's older toolbar button (`<IconButton active title onClick>`). */
export function IconButton(p: ButtonProps): ReactNode {
  return Button({ ...p, variant: 'ghost' });
}

/** @alias Storybook exports the same button under both names. */
export const ToggleButton = Button;

export type SelectOption = { title: string; value: string; icon?: ReactNode | undefined };

export function Select(
  p: WithChildren & {
    options: SelectOption[];
    defaultOptions?: string | string[] | undefined;
    onSelect?: ((value: string) => void) | undefined;
    onChange?: ((value: string) => void) | undefined;
    ariaLabel?: string | undefined;
    icon?: ReactNode | undefined;
    disabled?: boolean | undefined;
  },
): ReactNode {
  const initial = Array.isArray(p.defaultOptions) ? p.defaultOptions[0] : p.defaultOptions;
  const [value, setValue] = useState(initial ?? '');
  const chosen = p.options.find((o) => o.value === (initial ?? value));
  const name = p.ariaLabel ?? '';
  return createElement(
    'button',
    {
      type: 'button',
      className: 'soroe-select',
      title: p.ariaLabel,
      'aria-label': [name, chosen?.title].filter(Boolean).join(': '),
      'aria-haspopup': 'listbox',
      'aria-expanded': false,
      disabled: p.disabled,
      onMouseDown: keepFocus,
      onClick: (e: { currentTarget: HTMLElement }) => {
        toggleSelectList(e.currentTarget, {
          label: name,
          items: p.options,
          value: chosen?.value,
          onChange: (v) => {
            setValue(v);
            p.onSelect?.(v);
            p.onChange?.(v);
          },
        });
      },
    },
    p.icon ?? null,
    createElement('span', null, chosen?.title ?? p.children ?? name),
  );
}

/** Hides its content when the panel is not the selected one. */
export function AddonPanel({
  active,
  children,
}: WithChildren & { active?: boolean | undefined }): ReactNode {
  return active === false
    ? null
    : createElement('div', { className: 'soroe-addon-panel' }, children);
}

export function Badge({
  children,
  status,
}: WithChildren & { status?: string | undefined }): ReactNode {
  return createElement(
    'span',
    { className: cls('soroe-badge', status !== undefined && status !== '' && `is-${status}`) },
    children,
  );
}

export function Separator(): ReactNode {
  return createElement('span', { className: 'soroe-sep' });
}

export function Spaced({
  children,
}: WithChildren & { row?: boolean | undefined; col?: number | undefined }): ReactNode {
  return createElement('div', { className: 'soroe-spaced' }, children);
}

export function Link(
  p: WithChildren &
    Styled &
    Click & {
      href?: string | undefined;
      target?: string | undefined;
      rel?: string | undefined;
      withArrow?: boolean | undefined;
    },
): ReactNode {
  const { href, target, rel, onClick, style } = p;
  return createElement(
    'a',
    { className: cls('soroe-a', p.className), href, target, rel, onClick, style },
    p.children,
    p.withArrow === true ? ' ›' : null,
  );
}

export type TooltipLink = {
  id: string;
  title: ReactNode;
  onClick?: (() => void) | undefined;
  active?: boolean | undefined;
  href?: string | undefined;
  right?: ReactNode | undefined;
  icon?: ReactNode | undefined;
};

/** A list of links / actions (what `WithTooltip` usually shows). */
export function TooltipLinkList({ links }: { links: TooltipLink[] | TooltipLink[][] }): ReactNode {
  return createElement(
    'div',
    { className: 'soroe-menu-body', role: 'menu' },
    links.flat().map((l) =>
      createElement(
        l.href === undefined ? 'button' : 'a',
        {
          key: l.id,
          type: l.href === undefined ? 'button' : undefined,
          href: l.href,
          role: 'menuitem',
          className: cls('soroe-menu-item', l.active === true && 'is-active'),
          onClick: l.onClick,
        },
        l.icon ?? null,
        l.title,
        l.right ?? null,
      ),
    ),
  );
}

type TooltipContent = ReactNode | ((api: { onHide: () => void }) => ReactNode);

/** Opens `tooltip` under its children on click (a `<details>` menu, like the built-in tools). */
export function WithTooltip(
  p: WithChildren & {
    tooltip: TooltipContent;
    closeOnOutsideClick?: boolean | undefined;
    trigger?: string | undefined;
  },
): ReactNode {
  const [open, setOpen] = useState(false);
  const onHide = (): void => {
    setOpen(false);
  };
  const content = typeof p.tooltip === 'function' ? p.tooltip({ onHide }) : p.tooltip;
  return createElement(
    'details',
    {
      className: 'soroe-menu',
      open,
      onToggle: (e: { currentTarget: { open: boolean } }) => {
        setOpen(e.currentTarget.open);
      },
    },
    createElement('summary', { className: 'soroe-addon-summary' }, p.children),
    open ? content : null,
  );
}

export function TabButton(p: ButtonProps): ReactNode {
  return createElement(
    'button',
    {
      type: 'button',
      className: cls('soroe-tab', p.active === true && 'is-active'),
      onClick: p.onClick,
    },
    p.children,
  );
}

/** Plain headings and text, as `storybook/internal/components` re-exports them. */
export function H1({ children }: WithChildren): ReactNode {
  return createElement('h1', null, children);
}
export function H2({ children }: WithChildren): ReactNode {
  return createElement('h2', null, children);
}
export function H3({ children }: WithChildren): ReactNode {
  return createElement('h3', null, children);
}
export function P({ children }: WithChildren): ReactNode {
  return createElement('p', null, children);
}
export function Code({ children }: WithChildren): ReactNode {
  return createElement('code', { className: 'soroe-code' }, children);
}
