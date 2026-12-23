import { empty, errorBox, panelHead } from '#ui';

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
import { currentOverlay, endOverlay, overlayControls } from './overlay';
import { ADDON_ID, OVERLAY, PARAM_KEY, READY } from './shared';
import { designsOf, figmaImagesRequest, figmaTarget, type DesignSpec } from './spec';

import s from './design.module.css';

const keyOf = (designs: DesignSpec[]): string => JSON.stringify(designs);

const views = new Map<string, HTMLElement>();
/** The designs that the one over the story is from. */
let laidFrom: string | undefined;

/** An image that can be laid over the story, with the controls for that. */
function overlayImage(src: string, spec: DesignSpec): HTMLElement[] {
  const img = h('img', { src, alt: spec.name ?? t('Design') });
  const controls = overlayControls(
    () => img.src, // absolute, whatever address the canvas has
    (overlay) => {
      [laidFrom] = views.keys();
      addons.getChannel().emit(OVERLAY, overlay);
    },
  );
  return [controls, img];
}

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
    return empty(t('figspec needs a Figma URL with ?node-id= and an accessToken.'));
  }
  const box = h('div', null, t('Loading from Figma…'));
  void (async () => {
    try {
      const res = await fetch(request.url, { headers: request.headers });
      const body: unknown = await res.json();
      const images = isRecord(body) && isRecord(body['images']) ? body['images'] : {};
      const src = target?.nodeId === undefined ? undefined : images[target.nodeId];
      if (!res.ok || typeof src !== 'string')
        throw new Error(`Figma answered ${String(res.status)}`);
      box.replaceChildren(...overlayImage(src, spec));
    } catch (error) {
      box.replaceChildren(
        errorBox(t('Could not load the frame: {error}', { error: String(error) })),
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
  const head = panelHead(h('strong', null, spec.name ?? spec.type), open);
  if (spec.type === 'link') return h('section', { class: s['design'] }, head);
  if (spec.type === 'figspec') return h('section', { class: s['design'] }, head, figspecView(spec));
  const body =
    spec.type === 'image'
      ? overlayImage(spec.url, spec)
      : h('iframe', {
          src: spec.type === 'figma' ? figmaEmbed(spec.url) : spec.url,
          title: spec.name ?? t('Design'),
          allowfullscreen: true,
          loading: 'lazy',
          referrerpolicy: 'no-referrer',
        });
  return h('section', { class: s['design'] }, head, body);
}

/** Keeps the embedded iframes alive while args change: the same designs give the same node. */
function designsView(designs: DesignSpec[]): HTMLElement {
  const key = keyOf(designs);
  const kept = views.get(key);
  if (kept !== undefined) return kept;
  const el = h(
    'div',
    { class: s['designs'] },
    designs.map((d) => view(d)),
  );
  views.clear();
  views.set(key, el);
  return el;
}

function DesignPanel(): HTMLElement {
  return designsView(designsOf({ [PARAM_KEY]: useParameter(PARAM_KEY) }));
}

addons.register(ADDON_ID, (api) => {
  api.on(READY, () => {
    const overlay = currentOverlay();
    if (overlay === undefined) return;
    // Args changed, or a story with the same designs: it stays. Else it is another component's
    if (laidFrom === keyOf(designsOf({ [PARAM_KEY]: api.getCurrentParameter(PARAM_KEY) })))
      api.emit(OVERLAY, overlay);
    else endOverlay();
  });
  addons.add(`${ADDON_ID}/panel`, {
    type: types.PANEL,
    title: t('Design'),
    paramKey: PARAM_KEY,
    match: ({ viewMode }) => viewMode === 'story',
    disabled: (parameters) => designsOf(parameters).length === 0,
    render: () => DesignPanel(),
  });
});
