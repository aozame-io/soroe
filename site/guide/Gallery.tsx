/** @jsxImportSource preact */
/** ギャラリー（docs/gallery.md の `<CatalogGallery />`）。カタログのカードと、名前での絞り込み。中身は site/gallery.ts */
import type { BlockProps } from '@najimu/docs';
import { Badge, Link, SearchField } from '@najimu/ui/preact';
import { useState } from 'preact/hooks';

import { SOURCES } from '../../bench/oss/sources';
import { CATALOG_DIR, OPEN_SOURCE, type SampleCatalog, SAMPLES, THEMED } from '../gallery';
import { ENGLISH, type Locale, LOCALES } from '../locales';
import { DEMO_DIR, DEMOS, REPO, SITE } from '../meta';
import { CARDS_DIR } from './images';

type Card = {
  id: string;
  name: string;
  /** 名前の下に並べる短い説明 */
  facts: string[];
  href: string;
  badge?: string;
  links: { text: string; href: string }[];
};

/** 名前・組織・レンダラーのどれかに、打った言葉が全部入っているか */
const matches = ({ name, facts }: Card, query: string): boolean => {
  const text = [name, ...facts].join(' ').toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/u)
    .every((word) => text.includes(word));
};

const openSource = (words: Locale['gallery']): Card[] =>
  OPEN_SOURCE.map(({ id, name, by, renderer, stories, license, source, dir, shot }) => {
    const { url, sha } = SOURCES[source];
    // どのチャンネルのページからも、サイトの直下に 1 つだけあるものを開く。チャンネルの外なので、絶対 URL で書く
    const home = `${SITE}${CATALOG_DIR}/${id}/`;
    return {
      id,
      name,
      facts: [by, renderer, words.stories.replace('{count}', String(stories))],
      href: `${home}?${shot}`,
      badge: words.unofficial,
      links: [
        { text: words.source, href: `${url}/tree/${sha}/${dir}` },
        { text: `${words.licenses} (${license})`, href: `${home}LICENSES.txt` },
      ],
    };
  });

const samples = (list: SampleCatalog[], words: Locale['gallery'], base: string): Card[] =>
  list.map(({ id, name, renderer, shot }) => ({
    id,
    name,
    facts: ['Soroe', renderer],
    href: `${base}${DEMO_DIR}/${id}/?${shot}`,
    links: [{ text: words.source, href: `${REPO}/tree/main/${DEMOS[id] ?? ''}` }],
  }));

function CatalogCard({ card, base }: { card: Card; base: string }) {
  const { id, name, facts, href, badge, links } = card;
  return (
    <li class="soroe-card">
      <img src={`${base}${CARDS_DIR}/${id}.jpg`} alt="" width={960} height={600} loading="lazy" />
      <div>
        {/* カード全体が押せる（リンクの範囲は CSS の ::after で広げる） */}
        <a class="soroe-card-name" href={href}>
          {name}
        </a>
        <p>{facts.join(' · ')}</p>
        <p class="soroe-card-links">
          {badge === undefined ? null : <Badge>{badge}</Badge>}
          {links.map(({ text, href: to }) => (
            <Link key={text} href={to} target="_blank">
              {text}
            </Link>
          ))}
        </p>
      </div>
    </li>
  );
}

export default function CatalogGallery({ base, language }: BlockProps) {
  const [query, setQuery] = useState('');
  const words = (LOCALES[language] ?? ENGLISH).gallery;
  const groups = [
    { title: words.openSource, cards: openSource(words) },
    { title: words.themes, cards: samples(THEMED, words, base) },
    { title: words.samples, cards: samples(SAMPLES, words, base) },
  ].flatMap(({ title, cards }) => {
    const shown = cards.filter((card) => matches(card, query.trim()));
    return shown.length === 0 ? [] : [{ title, shown }];
  });
  return (
    <div class="soroe-gallery">
      <SearchField
        aria-label={words.filter}
        placeholder={words.filter}
        value={query}
        onInput={({ target }) => {
          if (target instanceof HTMLInputElement) setQuery(target.value);
        }}
      />
      {groups.length === 0 ? <p role="status">{words.empty}</p> : null}
      {groups.map(({ title, shown }) => (
        <section key={title}>
          <h2>{title}</h2>
          <ul>
            {shown.map((card) => (
              <CatalogCard key={card.id} card={card} base={base} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
