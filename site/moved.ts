/**
 * Soroe UI のガイド（前の /ui/）の引っ越し先。Soroe UI は Najimu という別のリポジトリになり、ガイドもそちらのサイトにある。
 * ページの名前は同じなので、無いページを開いたとき（theme/NotFound.ts）に、同じページへ送る。
 */
export const NAJIMU = 'https://aozame-io.github.io/najimu/';

const OLD =
  /^\/(?:(?:alpha|beta|rc|main)\/)?(?<language>(?:ja|zh)\/)?(?<demo>demo\/)?ui(?:\/(?<page>.*))?$/u;
/** 図のエディターのガイドは、このサイトに残っている */
const STAYED = /^diagram(?:-app)?(?:\.html)?$/u;

/** `path` はサイトを置くパス（/soroe/）より後ろで、`/` から始まる。引っ越していなければ undefined */
export function movedTo(path: string, site: string): string | undefined {
  const found = OLD.exec(path)?.groups;
  if (found === undefined) return undefined;
  const { language = '', page = '', demo } = found;
  // カタログは Najimu のサイトに無いので、ガイドの入口へ送る
  if (demo !== undefined) return NAJIMU;
  return `${STAYED.test(page) ? `${site}main/` : NAJIMU}${language}${page}`;
}
