/**
 * Design addon (manager): a "Design" panel that embeds the story's design next to it.
 *
 *   parameters: { design: { type: 'figma', url: 'https://www.figma.com/design/…' } }
 *   parameters: { design: [{ name: 'Spec', type: 'image', url: '/spec.png' }, { type: 'link', url }] }
 *
 * Types: `figma` (Figma's embed), `iframe` (any embeddable page), `image`, `link`.
 */
import { h } from '../../client/manager/dom';
import { register, type ManagerContext } from '../../client/manager/registry';
import { designsOf, type DesignSpec } from './spec';

function figmaEmbed(url: string): string {
  return `https://www.figma.com/embed?embed_host=web-catalog&url=${encodeURIComponent(url)}`;
}

function view(spec: DesignSpec): HTMLElement {
  const open = h('a', { href: spec.url, target: '_blank', rel: 'noreferrer' }, 'Open in new tab');
  const head = h(
    'div',
    { class: 'wc-actions-head' },
    h('strong', null, spec.name ?? spec.type),
    open,
  );
  if (spec.type === 'link') return h('section', { class: 'wc-design' }, head);
  const body =
    spec.type === 'image'
      ? h('img', { src: spec.url, alt: spec.name ?? 'Design' })
      : h('iframe', {
          src: spec.type === 'figma' ? figmaEmbed(spec.url) : spec.url,
          title: spec.name ?? 'Design',
          allowfullscreen: true,
          loading: 'lazy',
          referrerpolicy: 'no-referrer',
        });
  return h('section', { class: `wc-design is-${spec.type}` }, head, body);
}

register('design', (api) => {
  let cache: { key: string; el: HTMLElement } | undefined;
  api.addPanel({
    id: 'design',
    title: 'Design',
    order: 60,
    match: (ctx: ManagerContext) => ctx.viewMode !== 'docs' && designsOf(ctx.parameters).length > 0,
    render: (ctx, el) => {
      const designs = designsOf(ctx.parameters);
      const key = JSON.stringify(designs);
      // Keep the embedded iframes alive while args change; reload only when the design changed.
      if (cache?.key === key && el.contains(cache.el)) return undefined;
      cache = {
        key,
        el: h(
          'div',
          { class: 'wc-designs' },
          designs.map((d) => view(d)),
        ),
      };
      return cache.el;
    },
  });
});
