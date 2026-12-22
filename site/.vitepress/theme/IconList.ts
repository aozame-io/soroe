/**
 * docs/ui/icons.md の `<IconList />`。言葉で探せて、押すと import の 1 行をコピーする。
 * 絵と探し方は、Soroe UI のカタログの一覧（packages/ui-catalog/stories/iconList.tsx）と同じものを使う。
 */
import { useData } from 'vitepress';
import { computed, defineComponent, h, ref } from 'vue';

import { findIcons, importLine } from '../../../packages/icons/search';
import { ENGLISH, LOCALES, translationOf } from '../../locales';
import { data as icons } from './icons.data';

const FRAMEWORKS = { react: 'React', preact: 'Preact', hono: 'hono/jsx' };

const drawing = (d: string) =>
  h(
    'svg',
    {
      viewBox: '0 0 16 16',
      width: 24,
      height: 24,
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 1.3,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
    },
    [h('path', { d })],
  );

export const IconList = defineComponent(() => {
  const { page } = useData();
  const search = ref('');
  const framework = ref('react');
  const said = ref('');
  const text = computed(
    () => (LOCALES[translationOf(page.value.relativePath)?.code ?? ''] ?? ENGLISH).icons,
  );
  const found = computed(() => findIcons(icons, search.value));

  const copy = async (name: string): Promise<void> => {
    const line = importLine(name, framework.value);
    const { copied, refused } = text.value;
    said.value = await navigator.clipboard.writeText(line).then(
      () => copied.replace('{line}', line),
      () => refused.replace('{line}', line),
    );
  };

  const bar = () =>
    h('div', { class: 'soroe-icons-bar' }, [
      h('input', {
        type: 'search',
        class: 'soroe-gallery-filter',
        placeholder: text.value.search,
        'aria-label': text.value.search,
        value: search.value,
        onInput: ({ target }: Event) => {
          if (target instanceof HTMLInputElement) search.value = target.value;
        },
      }),
      h(
        'select',
        {
          class: 'soroe-icons-framework',
          'aria-label': text.value.framework,
          value: framework.value,
          onChange: ({ target }: Event) => {
            if (target instanceof HTMLSelectElement) framework.value = target.value;
          },
        },
        Object.entries(FRAMEWORKS).map(([value, name]) => h('option', { value }, name)),
      ),
    ]);

  return () => {
    const count = [...found.value.values()].reduce((sum, { length }) => sum + length, 0);
    const { groups } = text.value as { groups: Record<string, string> };
    return h('div', { class: 'soroe-icons' }, [
      bar(),
      h(
        'p',
        { role: 'status' },
        count === 0 ? text.value.empty : text.value.count.replace('{count}', String(count)),
      ),
      ...[...found.value].flatMap(([group, all]) => [
        h('h3', { key: group }, groups[group] ?? group),
        h(
          'ul',
          { key: `${group} icons` },
          all.map(({ name, words, d }) =>
            h('li', { key: name }, [
              h('button', { type: 'button', title: words, onClick: () => void copy(name) }, [
                drawing(d),
                name,
              ]),
            ]),
          ),
        ),
      ]),
      h('p', { class: 'soroe-icons-said', role: 'status' }, said.value),
    ]);
  };
});
