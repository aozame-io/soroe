/**
 * サイトのチャンネル。npm に出した版ごとに、そのタグのドキュメントと例のカタログを出す。
 *
 * - サイトの直下: 一番新しい正式版。まだ無いうちは、一番新しいプレリリースを断り書きつきで出す
 * - /alpha/・/beta/・/rc/: そのチャンネルの一番新しい版。正式版のほうが新しくなったら出さない
 * - /main/: まだ npm に出ていない main
 *
 * npm ではなく git のタグを見る。タグは全パッケージが npm に出そろってから打たれる（scripts/release.ts）ので、
 * 公開の途中の版を拾わない。
 */
import { DEMO_DIR, SITE } from './meta';

const PRERELEASES = ['alpha', 'beta', 'rc'] as const;
const VERSION = /^\d+\.\d+\.\d+(?:-(?<channel>alpha|beta|rc)\.\d+)?$/u;

export type Channel = {
  /** SITE より後ろのパス。直下は '' */
  path: string;
  /** ビルドする版。まだ出していない main は undefined */
  version: string | undefined;
};

const channelOf = (version: string): string | undefined =>
  VERSION.exec(version)?.groups?.['channel'];

/** 出すチャンネル。`versions` はこの仕組みでビルドできる版（順は問わない）。先頭がサイトの直下 */
export function channels(versions: string[]): Channel[] {
  const known = versions
    .filter((version) => VERSION.test(version))
    .toSorted((a, b) => Bun.semver.order(b, a));
  const stable = known.find((version) => channelOf(version) === undefined);
  const prereleases = PRERELEASES.flatMap((name) => {
    const version = known.find((v) => channelOf(v) === name);
    const isAhead =
      version !== undefined && (stable === undefined || Bun.semver.order(version, stable) > 0);
    return isAhead ? [{ path: `${name}/`, version }] : [];
  });
  const newest = known.find((version) => channelOf(version) !== undefined);
  return [
    { path: '', version: stable ?? newest },
    ...prereleases,
    { path: 'main/', version: undefined },
  ];
}

const label = ({ version }: Channel): string => (version === undefined ? 'main' : `v${version}`);

/** ビルドに渡す環境変数。どの版のビルドもこれを読む（currentChannel） */
export const channelEnv = (channel: Channel, all: Channel[]): Record<string, string> => ({
  SITE_PATH: channel.path,
  SITE_VERSION: channel.version ?? '',
  SITE_MENU: JSON.stringify(
    all
      // 直下と同じ版のチャンネルは、並べても見分けが付かない
      .filter(({ path, version }) => path === '' || version !== all[0]?.version)
      .map((other) => ({
        text: other.version === undefined ? 'main (unreleased)' : label(other),
        link: SITE + other.path,
        target: '_self',
      })),
  ),
});

/** Soroe UI のドキュメントが入った最初の版 */
const UI_SINCE = '0.1.0-alpha.4';

/** 版の切り替えの、Soroe UI の側に出すもの。Soroe UI の無い版は出さず、どれも Soroe UI のトップページを開く */
export const uiMenu = (menu: CurrentChannel['menu']): CurrentChannel['menu'] =>
  menu
    .filter(({ text }) => {
      const version = text.startsWith('v') ? text.slice(1) : undefined;
      return version === undefined || Bun.semver.order(version, UI_SINCE) >= 0;
    })
    .map(({ text, link, target }) => ({ text, link: `${link}ui/`, target }));

/** ページの上に出す断り書き。文は site/locales.ts の `channel` */
type Notice =
  | { kind: 'prerelease'; version: string; tag: string }
  /** `released` は出した版の URL。まだ何も載せていなければ無い */
  | { kind: 'unreleased'; released?: string };

type CurrentChannel = Channel & {
  label: string;
  /** 版の切り替えに並べるもの。手元のビルドでは空 */
  menu: { text: string; link: string; target: string }[];
  /** 正式版と手元のビルドには無い */
  notice: Notice | undefined;
};

function noticeOf({ path, version }: Channel): Notice | undefined {
  if (version === undefined) {
    return path === '' ? { kind: 'unreleased' } : { kind: 'unreleased', released: SITE };
  }
  const tag = channelOf(version);
  return tag === undefined ? undefined : { kind: 'prerelease', version, tag };
}

/** いまビルドしているチャンネル。環境変数が無ければ（手元・CI の site:build）、断り書きの無い直下として作る */
export function currentChannel(env: Record<string, string | undefined>): CurrentChannel {
  const { SITE_PATH: path = '', SITE_VERSION: given, SITE_MENU: menu = '[]' } = env;
  const channel = { path, version: given === '' ? undefined : given };
  return {
    ...channel,
    label: label(channel),
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- channelEnv が書いたもの
    menu: JSON.parse(menu) as CurrentChannel['menu'],
    notice: given === undefined ? undefined : noticeOf(channel),
  };
}

/**
 * 例のカタログ `name` を見比べる相手（`soroe build --compare`）。/main/ のショーケースだけが、公開済みの版のショーケースと見比べる。
 * 版のチャンネルと手元のビルドには、見比べる「前」が無い。
 */
export const comparedWith = ({ notice }: CurrentChannel, name: string): string | undefined =>
  name === 'showcase' && notice?.kind === 'unreleased' && notice.released !== undefined
    ? `${notice.released}${DEMO_DIR}/${name}/`
    : undefined;
