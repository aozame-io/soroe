/**
 * サイトのチャンネル。npm に出した版ごとに、そのタグのドキュメントと例のカタログを出す。
 *
 * - サイトの直下: 一番新しい正式版。まだ無いうちは、一番新しいプレリリースを断り書きつきで出す
 * - /alpha/・/beta/・/rc/: そのチャンネルの一番新しい版。正式版のほうが新しくなったら出さず、直下へ送る（site/moved.ts）
 * - /main/: まだ npm に出ていない main
 *
 * npm ではなく git のタグを見る。タグは全パッケージが npm に出そろってから打たれる（scripts/release/release.ts）ので、
 * 公開の途中の版を拾わない。
 */
import { SITE } from './meta';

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

/** 前に出していたが、正式版のほうが新しくなって出さなくなったプレリリースのチャンネルのパス */
export function retiredChannels(versions: string[]): string[] {
  const live = new Set(channels(versions).map(({ path }) => path));
  return PRERELEASES.filter((name) => versions.some((version) => channelOf(version) === name))
    .map((name) => `${name}/`)
    .filter((path) => !live.has(path));
}

const label = ({ version }: Channel): string => (version === undefined ? 'main' : `v${version}`);

/** ビルドに渡す環境変数。どの版のビルドもこれを読む（いまの main は @najimu/docs、0.1.0-beta.4 までは、そのタグの site/channels.ts） */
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
