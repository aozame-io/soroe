/**
 * docs/ui/icons.md の `<IconList />`。言葉で探せて、押すと import の 1 行をコピーする。
 * 絵と探し方は、Soroe UI のカタログの一覧（packages/ui-catalog/stories/iconList.tsx）と同じものを使う。
 */
import { useData } from 'vitepress';
import { computed, defineComponent, h, ref } from 'vue';

import { parts } from '../../../packages/icons/parts';
import { findIcons, importLine, STYLES, type Style } from '../../../packages/icons/search';
import { styleWords } from '../../iconStyles';
import { ENGLISH, LOCALES, translationOf } from '../../locales';
import { data as icons } from './icons.data';

const FRAMEWORKS = { react: 'React', preact: 'Preact', hono: 'hono/jsx' };

/** As the components draw it (packages/icons/src/svg.ts), in the chosen style. */
function drawing(icon: { d: string; solid: string }, style: Style) {
  const isSolid = style === 'solid';
  const isSharp = style === 'sharp';
  const { shapes, lines } = parts(isSolid ? icon.solid : icon.d);
  const tone = { solid: 1, duotone: 0.2, line: 0, sharp: 0 }[style];
  return h(
    'svg',
    {
      viewBox: '0 0 16 16',
      width: 24,
      height: 24,
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': isSolid ? 1.6 : 1.3,
      'stroke-linecap': isSharp ? 'square' : 'round',
      'stroke-linejoin': isSharp ? 'miter' : 'round',
      'aria-hidden': 'true',
    },
    [
      shapes === ''
        ? null
        : h('path', {
            d: shapes,
            fill: 'currentColor',
            'fill-opacity': tone,
            'fill-rule': 'evenodd',
          }),
      lines === '' ? null : h('path', { d: lines }),
    ],
  );
}

export const IconList = defineComponent(() => {
  const { page } = useData();
  const search = ref('');
  const framework = ref('react');
  const style = ref<Style>('line');
  const said = ref('');
  const text = computed(
    () => (LOCALES[translationOf(page.value.relativePath)?.code ?? ''] ?? ENGLISH).icons,
  );
  const styles = computed(() => styleWords(translationOf(page.value.relativePath)?.code));
  const found = computed(() => findIcons(icons, search.value));

  const copy = async (name: string): Promise<void> => {
    const line = importLine(name, framework.value, style.value);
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
      h(
        'select',
        {
          class: 'soroe-icons-framework',
          'aria-label': styles.value.label,
          value: style.value,
          onChange: ({ target }: Event) => {
            const chosen = target instanceof HTMLSelectElement ? target.value : '';
            style.value = STYLES.find((one) => one === chosen) ?? 'line';
          },
        },
        STYLES.map((value) => h('option', { value }, styles.value[value])),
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
          all.map(({ name, words, ...icon }) =>
            h('li', { key: name }, [
              h('button', { type: 'button', title: words, onClick: () => void copy(name) }, [
                drawing(icon, style.value),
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
