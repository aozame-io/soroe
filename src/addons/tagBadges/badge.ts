/** The badge element of the sidebar, the toolbar and MDX pages, and what its `tooltip` opens. */
import { h } from '#ui/dom';

import {
  type Badge,
  type BadgeContext,
  type BadgeTooltipMessage,
  badgeStyle,
  styleText,
} from './shared';

const COMPACT_WIDTH = 40;
const TOOLTIP_STYLE = styleText({
  position: 'fixed',
  margin: 0,
  boxSizing: 'border-box',
  maxWidth: 280,
  padding: '8px 12px',
  border: '1px solid #8884',
  borderRadius: 6,
  background: 'var(--soroe-surface, Canvas)',
  color: 'var(--soroe-text, CanvasText)',
  boxShadow: '0 2px 10px #0003',
  font: '14px/1.5 system-ui, sans-serif',
  textAlign: 'start',
  whiteSpace: 'normal',
});

let ids = 0;

/** Opens in the top layer, centred under the badge and inside the window. */
function place(tooltip: HTMLElement, badge: HTMLElement): void {
  const { left, width, bottom } = badge.getBoundingClientRect();
  const max = innerWidth - tooltip.offsetWidth - 8;
  const x = Math.min(max, left + width / 2 - tooltip.offsetWidth / 2);
  tooltip.style.left = `${String(Math.max(8, x))}px`;
  tooltip.style.top = `${String(bottom + 6)}px`;
}

function message({ title, desc, links: given = [] }: BadgeTooltipMessage): (HTMLElement | null)[] {
  const links = given.filter((l) => l.href !== undefined || l.onClick !== undefined);
  return [
    title === undefined || title === '' ? null : h('strong', { style: 'display:block' }, title),
    desc === undefined || desc === '' ? null : h('div', null, desc),
    links.length === 0
      ? null
      : h(
          'div',
          { style: 'display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:6px' },
          links.map((link) => {
            const onClick = (): void => link.onClick?.();
            const style = 'color:var(--soroe-accent, LinkText);font:inherit';
            // Without an address it is a button; the message stays open, as after a link
            return link.href === undefined
              ? h(
                  'button',
                  {
                    type: 'button',
                    style: `${style};padding:0;border:0;background:none;cursor:pointer;text-decoration:underline`,
                    onClick,
                  },
                  link.title,
                )
              : h('a', { href: link.href, style, onClick }, link.title);
          }),
        ),
  ];
}

/** Text shows while the badge is hovered or focused; a message opens and closes with a click. */
function withTooltip(badge: HTMLElement, tooltip: string | BadgeTooltipMessage): HTMLElement[] {
  ids += 1;
  const id = `soroe-tag-badge-tooltip-${String(ids)}`;
  if (typeof tooltip === 'string') {
    const tip = h(
      'span',
      { id, popover: 'manual', role: 'tooltip', style: TOOLTIP_STYLE },
      tooltip,
    );
    const show = (): void => {
      tip.showPopover();
      place(tip, badge);
    };
    const hide = (): void => tip.hidePopover();
    ['mouseenter', 'focus'].forEach((type) => {
      badge.addEventListener(type, show);
    });
    ['mouseleave', 'blur'].forEach((type) => {
      badge.addEventListener(type, hide);
    });
    badge.setAttribute('aria-describedby', id);
    return [badge, tip];
  }
  const label = tooltip.title ?? badge.textContent;
  const box = h(
    'div',
    { id, popover: 'auto', role: 'dialog', 'aria-label': label, style: TOOLTIP_STYLE },
    message(tooltip),
  );
  box.addEventListener('toggle', () => place(box, badge));
  badge.setAttribute('popovertarget', id);
  // Escape is also a shortcut of the UI, which would keep the browser from closing the message
  [badge, box].forEach((el) => {
    el.addEventListener('keydown', (e) => {
      if (!(e instanceof KeyboardEvent) || e.key !== 'Escape') return;
      e.stopPropagation();
      box.hidePopover();
    });
  });
  return [badge, box];
}

/** A badge element. In the sidebar the row is the button, so its badge has no tooltip. */
export function renderBadge(badge: Badge, context: BadgeContext, compact = false): HTMLElement {
  const { text, shortText, style, tooltip } = badge;
  const isButton = context !== 'sidebar' && tooltip !== undefined && tooltip !== '';
  const base: Record<string, string | number> = {
    display: 'inline-block',
    flexShrink: 0,
    border: 'none',
    fontFamily: 'inherit',
    fontSize: 12,
    lineHeight: '12px',
    fontWeight: 700,
    borderRadius: '3em',
    padding: context === 'sidebar' ? '3px 8px' : '4px 12px',
    backgroundColor: 'var(--soroe-surface-hover, #ecf4f9)',
    color: 'var(--soroe-text, #2e3438)',
    whiteSpace: 'nowrap',
    ...(isButton ? { cursor: 'help' } : {}),
  };
  if (context === 'sidebar')
    Object.assign(base, { overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' });
  if (compact)
    Object.assign(base, {
      width: `${String(COMPACT_WIDTH)}px`,
      padding: '3px 6px',
      textAlign: 'center',
    });
  const el = h(
    isButton ? 'button' : 'span',
    {
      class: 'soroe-tag-badge',
      style: styleText({ ...base, ...badgeStyle(style) }),
      title: compact ? text : undefined,
      type: isButton ? 'button' : undefined,
      'data-context': context,
    },
    compact ? (shortText ?? text) : text,
  );
  return isButton ? h('span', { style: 'display:inline-flex' }, withTooltip(el, tooltip)) : el;
}
