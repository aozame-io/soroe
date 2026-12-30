/** The badges of the tag badges addon in MDX pages, and the tooltips of badges. */
import { beforeAll, describe, expect, test } from 'bun:test';

import type { CsfModule } from '../../../src/story/run/compose';
import { connectBridge, dispatch } from '../../../src/story/run/hub';
import { renderBadge } from '../../../src/ui/addons/tagBadges/badge';
import { CustomBadge, MDXBadges } from '../../../src/ui/addons/tagBadges/blocks';
import type { TagBadgeParameters } from '../../../src/ui/addons/tagBadges/shared';
import { csf, index, mdx } from '../../support/docsPage';
import { fake } from '../../support/managerFake';

/** What went from the page to the manager. */
const sent: [string, unknown[]][] = [];
const mod: CsfModule = {
  ...csf(),
  default: { title: 'Comp/Button', component: 'my-button', tags: ['dev', 'new'] },
  Small: { args: { label: 'S' } },
};
const badges = (root: ParentNode): string[] =>
  [...root.querySelectorAll('.soroe-tag-badge')].map((b) => b.textContent);

beforeAll(async () => {
  // a story's tags are those of the index
  index.entries['comp-button--small'].tags = ['dev', 'new', 'deprecated', 'status:done'];
  const { setConfig } = await import('../../../src/ui/manager/registry');
  const { defaultConfig } = await import('../../../src/ui/addons/tagBadges/shared');
  setConfig({
    tagBadges: [
      {
        tags: { prefix: 'status' },
        badge: ({ entry, tag, context }) => ({
          text: `${tag} in ${context}`,
          tooltip: {
            title: 'Status',
            links: [
              { title: 'Board', href: '/board' },
              { title: 'Gone', onClick: () => undefined },
            ],
          },
          style: entry === undefined ? 'green' : 'red',
        }),
      },
      { tags: 'dev', badge: { text: 'in dev' }, display: { mdx: 'story' } },
      ...defaultConfig,
    ] satisfies TagBadgeParameters,
  });
  await import('../../../src/ui/addons/tagBadges/manager');
  // the manager's side of the channel: its answers come back to the page
  fake.api.on('storybook/addon-tag-badges/mdxBadgeRenderResponse', (response) => {
    dispatch('storybook/addon-tag-badges/mdxBadgeRenderResponse', [response]);
  });
  connectBridge({
    post: (event, args) => {
      sent.push([event, args]);
      fake.api.emit(event, ...args);
    },
  } as Parameters<typeof connectBridge>[0]);
});

describe('blocks', () => {
  test("MDXBadges shows the badges of a file's or a story's tags", async () => {
    const page = await mdx(() => MDXBadges({ of: mod }), { mod });
    // `dev` shows for stories only
    expect(badges(page)).toEqual(['New']);
    expect(sent.at(-1)?.[1][0]).toMatchObject({ type: 'component', context: 'mdx' });
    const story = await mdx(() => MDXBadges({ of: mod['Small'] }), { mod });
    expect(badges(story)).toEqual(['status:done in mdx', 'in dev', 'New', 'Deprecated']);
    // a function cannot cross to the page: only the link with an address is there
    expect([...story.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual(['/board']);
    expect(story.textContent).not.toContain('Gone');
  });

  test('MDXBadges refuses a mistyped reference', () => {
    expect(() => MDXBadges({ of: undefined })).toThrow('mistype');
  });

  test('CustomBadge is a badge without a tag', async () => {
    const page = await mdx(() => CustomBadge({ text: 'Draft', style: 'turquoise' }));
    expect(badges(page)).toEqual(['Draft']);
    expect(page.querySelector('.soroe-tag-badge')?.getAttribute('style')).toContain('hsl(157');
  });
});

describe('tooltips', () => {
  const calls: string[] = [];
  beforeAll(() => {
    Object.assign(HTMLElement.prototype, {
      showPopover: () => calls.push('show'),
      hidePopover: () => calls.push('hide'),
    });
  });

  test('text shows while the badge is hovered or focused', () => {
    const el = renderBadge({ text: 'New', tooltip: 'Fresh' }, 'toolbar');
    const badge = el.querySelector('button');
    const tip = el.querySelector<HTMLElement>('[role="tooltip"]');
    expect(tip?.textContent).toBe('Fresh');
    expect(badge?.getAttribute('aria-describedby')).toBe(tip?.id ?? '');
    ['mouseenter', 'mouseleave', 'focus', 'blur'].forEach((type) => {
      badge?.dispatchEvent(new Event(type));
    });
    expect(calls).toEqual(['show', 'hide', 'show', 'hide']);
    expect(tip?.style.top).toBe('6px');
  });

  test('opens centred under the badge, but inside the window', () => {
    const el = renderBadge({ text: 'New', tooltip: 'Fresh' }, 'toolbar');
    const badge = el.querySelector('button');
    const tip = el.querySelector<HTMLElement>('[role="tooltip"]');
    if (badge === null || tip === null) throw new Error('no badge');
    const at = (left: number): string => {
      badge.getBoundingClientRect = () => new DOMRect(left, 20, 40, 10);
      badge.dispatchEvent(new Event('focus'));
      return `${tip.style.left} ${tip.style.top}`;
    };
    Object.defineProperty(tip, 'offsetWidth', { value: 100 });
    expect(at(300)).toBe('270px 36px');
    expect(at(0)).toBe('8px 36px');
    expect(at(innerWidth - 40)).toBe(`${String(innerWidth - 108)}px 36px`);
  });

  test('a badge is a button only where it can open something', () => {
    const shown = (context: 'sidebar' | 'toolbar', tooltip?: string, compact = false): string[] => {
      const el = renderBadge(
        { text: 'New', shortText: 'N', ...(tooltip === undefined ? {} : { tooltip }) },
        context,
        compact,
      );
      const badge = el.querySelector<HTMLElement>('button') ?? el;
      return [badge.tagName, badge.textContent, badge.style.cursor, badge.title, badge.style.width];
    };
    expect(shown('toolbar', 'Fresh')).toEqual(['BUTTON', 'New', 'help', '', '']);
    expect(shown('toolbar', '')).toEqual(['SPAN', 'New', '', '', '']);
    expect(shown('toolbar')).toEqual(['SPAN', 'New', '', '', '']);
    expect(shown('sidebar', 'Fresh', true)).toEqual(['SPAN', 'N', '', 'New', '40px']);
  });

  test('a message opens with a click and has its links', () => {
    let clicked = 0;
    const links = [
      { title: 'Docs', href: 'https://example.com' },
      {
        title: 'Open',
        onClick: () => {
          clicked += 1;
        },
      },
      { title: 'Nothing' },
    ];
    const tooltip = { title: 'New', desc: 'Added in May', links };
    const el = renderBadge({ text: 'N', tooltip }, 'toolbar');
    const box = el.querySelector<HTMLElement>('[role="dialog"]');
    expect(box?.getAttribute('aria-label')).toBe('New');
    expect(box?.textContent).toBe('NewAdded in MayDocsOpen');
    expect(box?.querySelector('a')?.getAttribute('href')).toBe('https://example.com');
    box?.querySelector('button')?.click();
    expect(clicked).toBe(1);
    box?.dispatchEvent(new Event('toggle'));
    expect(box?.style.left).toBe('8px');
    calls.length = 0;
    const key = (k: string): Event => new KeyboardEvent('keydown', { key: k, bubbles: true });
    box?.dispatchEvent(key('Enter'));
    box?.dispatchEvent(key('Escape'));
    expect(calls).toEqual(['hide']);
    // the row of the sidebar is a button already
    expect(renderBadge({ text: 'N', tooltip }, 'sidebar').tagName).toBe('SPAN');
  });
});
