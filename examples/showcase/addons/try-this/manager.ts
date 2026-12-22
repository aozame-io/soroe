/**
 * An addon of this project's own: a panel that says what to try on the open story.
 * Stories fill it in with `parameters.tryThis`.
 */
import { addons, h, types, useParameter } from '@soroe/soroe/manager';

type TryThis = {
  /** What the story shows off */
  feature: string;
  steps: string[];
  /** Page of the documentation, after `https://aozame-io.github.io/soroe/` */
  docs: string;
};

const DOCS = 'https://aozame-io.github.io/soroe/';

function Panel(): HTMLElement {
  const guide = useParameter<TryThis>('tryThis');
  if (guide === undefined) {
    return h('p', { style: 'margin: 16px' }, 'Nothing special here: open Controls and play.');
  }
  return h(
    'div',
    { style: 'max-width: 640px; padding: 16px; line-height: 1.6' },
    h('strong', { style: 'font-size: 15px' }, guide.feature),
    h('ol', { style: 'padding-left: 20px' }, ...guide.steps.map((step) => h('li', null, step))),
    h('a', { href: DOCS + guide.docs, target: '_blank', rel: 'noopener' }, 'Read the docs'),
  );
}

addons.register('showcase/try-this', () => {
  addons.add('showcase/try-this/panel', {
    type: types.PANEL,
    title: 'Try this',
    paramKey: 'tryThis',
    render: () => Panel(),
  });
});
