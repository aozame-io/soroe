import { t } from '../../client/i18n';
import { isRecord } from '../../guards';
/**
 * Design addon (manager): a "Design" panel that embeds the story's design next to it.
 *
 *   parameters: { design: { type: 'figma', url: 'https://www.figma.com/design/…' } }
 *   parameters: { design: [{ name: 'Spec', type: 'image', url: '/spec.png' }, { type: 'link', url }] }
 *
 * Types: `figma` (Figma's embed), `figspec` (the frame rendered through Figma's REST API with
 * `accessToken`), `iframe` (any embeddable page), `image`, `link`.
 */
import { addons, h, types, useParameter } from '../../manager';
import { designsOf, figmaImagesRequest, figmaTarget, type DesignSpec } from './spec';

function figmaEmbed(url: string): string {
  return `https://www.figma.com/embed?embed_host=soroe&url=${encodeURIComponent(url)}`;
}

/** `figspec`: asks Figma's REST API for an SVG of the frame and shows it. */
function figspecView(spec: DesignSpec): HTMLElement {
  const target = figmaTarget(spec.url);
  const request =
    target === undefined || spec.accessToken === undefined
      ? undefined
      : figmaImagesRequest(target, spec.accessToken);
  if (request === undefined) {
    return h(
      'p',
      { class: 'soroe-empty' },
      t('figspec needs a Figma URL with ?node-id= and an accessToken.'),
    );
  }
  const box = h('div', { class: 'soroe-design-figspec' }, t('Loading from Figma…'));
  void (async () => {
    try {
      const res = await fetch(request.url, { headers: request.headers });
      const body: unknown = await res.json();
      const images = isRecord(body) && isRecord(body['images']) ? body['images'] : {};
      const src = target?.nodeId === undefined ? undefined : images[target.nodeId];
      if (!res.ok || typeof src !== 'string')
        throw new Error(`Figma answered ${String(res.status)}`);
      box.replaceChildren(h('img', { src, alt: spec.name ?? t('Design') }));
    } catch (error) {
      box.replaceChildren(
        h(
          'p',
          { class: 'soroe-error' },
          t('Could not load the frame: {error}', { error: String(error) }),
        ),
      );
    }
  })();
  return box;
}

function view(spec: DesignSpec): HTMLElement {
  const open = h(
    'a',
    { href: spec.url, target: '_blank', rel: 'noreferrer' },
    t('Open in new tab'),
  );
  const head = h(
    'div',
    { class: 'soroe-actions-head' },
    h('strong', null, spec.name ?? spec.type),
    open,
  );
  if (spec.type === 'link') return h('section', { class: 'soroe-design' }, head);
  if (spec.type === 'figspec')
    return h('section', { class: 'soroe-design is-image' }, head, figspecView(spec));
  const body =
    spec.type === 'image'
      ? h('img', { src: spec.url, alt: spec.name ?? t('Design') })
      : h('iframe', {
          src: spec.type === 'figma' ? figmaEmbed(spec.url) : spec.url,
          title: spec.name ?? t('Design'),
          allowfullscreen: true,
          loading: 'lazy',
          referrerpolicy: 'no-referrer',
        });
  return h('section', { class: `soroe-design is-${spec.type}` }, head, body);
}

const ADDON_ID = 'storybook/design';
const PARAM_KEY = 'design';

const views = new Map<string, HTMLElement>();

/** Keeps the embedded iframes alive while args change: the same designs give the same node. */
function designsView(designs: DesignSpec[]): HTMLElement {
  const key = JSON.stringify(designs);
  const kept = views.get(key);
  if (kept !== undefined) return kept;
  const el = h(
    'div',
    { class: 'soroe-designs' },
    designs.map((d) => view(d)),
  );
  views.clear();
  views.set(key, el);
  return el;
}

function DesignPanel(): HTMLElement {
  return designsView(designsOf({ [PARAM_KEY]: useParameter(PARAM_KEY) }));
}

addons.register(ADDON_ID, () => {
  addons.add(`${ADDON_ID}/panel`, {
    type: types.PANEL,
    title: t('Design'),
    paramKey: PARAM_KEY,
    match: ({ viewMode }) => viewMode === 'story',
    disabled: (parameters) => designsOf(parameters).length === 0,
    render: () => DesignPanel(),
  });
});
