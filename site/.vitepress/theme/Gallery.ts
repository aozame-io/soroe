/** ギャラリー（docs/gallery.md の `<CatalogGallery />`）。カタログのカードと、名前での絞り込み。中身は site/gallery.ts */
import { useData, withBase } from 'vitepress';
import { computed, defineComponent, h, ref } from 'vue';

import { SOURCES } from '../../../bench/oss/sources';
import { CATALOG_DIR, OPEN_SOURCE, type SampleCatalog, SAMPLES, THEMED } from '../../gallery';
import { ENGLISH, LOCALES, translationOf } from '../../locales';
import { BASE, DEMO_DIR, DEMOS, REPO } from '../../meta';

type Card = {
  id: string;
  name: string;
  /** 名前の下に並べる短い説明 */
  facts: string[];
  href: string;
  badge?: string;
  links: { text: string; href: string }[];
};

const IMAGES = import.meta.glob<string>('../../gallery/*.jpg', {
  eager: true,
  import: 'default',
});

/** 名前・組織・レンダラーのどれかに、打った言葉が全部入っているか */
const matches = ({ name, facts }: Card, query: string): boolean => {
  const text = [name, ...facts].join(' ').toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/u)
    .every((word) => text.includes(word));
};

const card = ({ id, name, facts, href, badge, links }: Card) =>
  h('li', { key: id, class: 'soroe-card' }, [
    h('img', {
      src: IMAGES[`../../gallery/${id}.jpg`],
      alt: '',
      width: 960,
      height: 600,
      loading: 'lazy',
    }),
    h('div', { class: 'soroe-card-body' }, [
      // カード全体が押せる（リンクの範囲は CSS の ::after で広げる）
      h('a', { class: 'soroe-card-name', href, target: '_self' }, name),
      h('p', { class: 'soroe-card-facts' }, facts.join(' · ')),
      h('p', { class: 'soroe-card-links' }, [
        badge === undefined ? null : h('span', { class: 'soroe-card-badge' }, badge),
        ...links.map(({ text, href: to }) => h('a', { href: to, target: '_blank' }, text)),
      ]),
    ]),
  ]);

export const Gallery = defineComponent(() => {
  const { page } = useData();
  const query = ref('');
  const text = computed(
    () => (LOCALES[translationOf(page.value.relativePath)?.code ?? ''] ?? ENGLISH).gallery,
  );

  const openSource = (): Card[] =>
    OPEN_SOURCE.map(({ id, name, by, renderer, stories, license, source, dir, shot }) => {
      const { url, sha } = SOURCES[source];
      // どのチャンネルのページからも、サイトの直下に 1 つだけあるものを開く
      const home = `${BASE}${CATALOG_DIR}/${id}/`;
      return {
        id,
        name,
        facts: [by, renderer, text.value.stories.replace('{count}', String(stories))],
        href: `${home}?${shot}`,
        badge: text.value.unofficial,
        links: [
          { text: text.value.source, href: `${url}/tree/${sha}/${dir}` },
          { text: `${text.value.licenses} (${license})`, href: `${home}LICENSES.txt` },
        ],
      };
    });

  const samples = (list: SampleCatalog[]): Card[] =>
    list.map(({ id, name, renderer, shot }) => ({
      id,
      name,
      facts: ['Soroe', renderer],
      href: withBase(`/${DEMO_DIR}/${id}/?${shot}`),
      links: [{ text: text.value.source, href: `${REPO}/tree/main/${DEMOS[id] ?? ''}` }],
    }));

  const group = (title: string, cards: Card[]) => {
    const shown = cards.filter((item) => matches(item, query.value.trim()));
    return shown.length === 0
      ? []
      : [h('h2', title), h('ul', { class: 'soroe-cards' }, shown.map(card))];
  };

  return () => {
    const groups = [
      ...group(text.value.openSource, openSource()),
      ...group(text.value.themes, samples(THEMED)),
      ...group(text.value.samples, samples(SAMPLES)),
    ];
    return h('div', { class: 'soroe-gallery' }, [
      h('input', {
        type: 'search',
        class: 'soroe-gallery-filter',
        placeholder: text.value.filter,
        'aria-label': text.value.filter,
        value: query.value,
        onInput: ({ target }: Event) => {
          if (target instanceof HTMLInputElement) query.value = target.value;
        },
      }),
      ...(groups.length === 0 ? [h('p', { role: 'status' }, text.value.empty)] : groups),
    ]);
  };
});
