/**
 * Doc blocks of the tag badges addon, for MDX pages: `<MDXBadges of={ButtonStories} />` and
 * `<CustomBadge text="Draft" />`. The badge config lives in the manager, so `MDXBadges` asks it
 * which badges the tags get, over the same events as `storybook-addon-tag-badges`.
 */
import { block } from '../../client/mdx/jsx-runtime';
import { activeScope } from '../../client/mdx/scope';
import { emit, on } from '../../client/preview/hub';
import { isRecord, stringArray } from '../../guards';
import { renderBadge } from './badge';
import { BADGES_REQUEST, BADGES_RESPONSE, type Badge } from './shared';

/** A badge of its own, without a tag. */
export const CustomBadge = block((props: Badge): Node => renderBadge(props, 'mdx'));

/** The tags of what `of` points to, as Storybook's `useOf` gives it. */
function tagsOf(of: unknown): { type: 'component' | 'story'; tags: string[] } {
  const found = activeScope().useOf(of ?? 'meta', ['meta', 'story']);
  const isStory = isRecord(found) && found['type'] === 'story';
  const source = isRecord(found) ? found[isStory ? 'story' : 'preparedMeta'] : undefined;
  return {
    type: isStory ? 'story' : 'component',
    tags: (isRecord(source) ? stringArray(source['tags']) : undefined) ?? [],
  };
}

const isBadge = (v: unknown): v is { badge: Badge } =>
  isRecord(v) && isRecord(v['badge']) && typeof v['badge']['text'] === 'string';

let requests = 0;

/**
 * The badges for the tags of a stories file (`of={ButtonStories}`) or of a story
 * (`of={ButtonStories.Primary}`); without `of`, those of the attached file.
 */
export const MDXBadges = block((props: { of?: unknown }): Node => {
  if ('of' in props && props.of === undefined)
    throw new Error('Unexpected `of={undefined}`, did you mistype a CSF file reference?');
  const { type, tags } = tagsOf(props.of);
  const out = document.createElement('span');
  out.className = 'soroe-tag-badges';
  out.style.cssText = 'display:inline-flex;gap:.25em;vertical-align:middle';
  requests += 1;
  const requestId = `mdx-${String(requests)}-${crypto.randomUUID()}`;
  const stop = on(BADGES_RESPONSE, (response: unknown) => {
    if (!isRecord(response) || response['requestId'] !== requestId) return;
    stop();
    const badges: unknown[] = Array.isArray(response['badges']) ? response['badges'] : [];
    out.replaceChildren(...badges.filter(isBadge).map(({ badge }) => renderBadge(badge, 'mdx')));
  });
  emit(BADGES_REQUEST, { tags, type, context: 'mdx', requestId });
  return out;
});
