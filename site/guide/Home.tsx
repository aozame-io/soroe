/** @jsxImportSource preact */
/** トップページ。言葉は docs/index.md の `hero` と `features`、動画の周りの言葉は site/locales.ts */
import type { PageProps } from '@najimu/docs';
import { ButtonLink } from '@najimu/ui/preact';

import { LOGO_MARK } from '../../src/shared/options/logo';
import { Overview } from './Overview';

type Action = { theme: string; text: string; link: string };
type Home = {
  hero: { name: string; text: string; tagline: string; actions: Action[] };
  features: { title: string; details: string; link: string }[];
};

export default function HomePage({ base, language, data }: PageProps) {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 自分たちの docs/index.md。形は tests/repo/guide.test.ts が見る
  const { hero, features } = data as Home;
  const { name, text, tagline, actions } = hero;
  const to = (link: string): string => base + link.slice(1);
  return (
    <>
      <div class="g-wide soroe-hero">
        <h1>
          <span
            class="soroe-hero-mark"
            // oxlint-disable-next-line react/no-danger -- 自分で書いた決まった絵
            dangerouslySetInnerHTML={{ __html: LOGO_MARK }}
          />
          {name}
        </h1>
        <p class="soroe-hero-text">
          {text
            .split('<wbr>')
            .flatMap((part, i) => (i === 0 ? [part] : [<wbr key={part} />, part]))}
        </p>
        <p class="soroe-hero-lead">{tagline}</p>
        <div class="soroe-hero-actions">
          {actions.map((action) => (
            <ButtonLink
              key={action.link}
              size="l"
              emphasis={action.theme === 'brand' ? 'strong' : 'normal'}
              href={to(action.link)}
            >
              {action.text}
            </ButtonLink>
          ))}
        </div>
      </div>
      <Overview base={base} language={language} />
      <ul class="g-wide soroe-features">
        {features.map(({ title, details, link }) => (
          <li key={title}>
            <h2>
              <a href={to(link)}>{title}</a>
            </h2>
            <p>{details}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
