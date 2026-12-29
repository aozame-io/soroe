/** できあがったページの HTML から、意味で探す検索に載せる節を取り出す */
import { translationOf } from '../locales';

export type Section = {
  /** サイトのパス。`ja/sharing/compare#the-three-views` */
  path: string;
  /** 節までの見出し。先頭がページの題 */
  titles: string[];
  text: string;
};

/** 出すとほかのページの場所を取る、一覧や知らせのページ（英語のページのパス） */
const LEFT_OUT = new Set([
  '404',
  'index',
  'whats-new',
  'gallery',
  'examples',
  'get-started/video-tour',
]);

const ENTITIES: Record<string, string> = { lt: '<', gt: '>', quot: '"', '#39': "'", amp: '&' };
const plain = (html: string): string =>
  html
    .replaceAll(/<[^>]*>/gu, ' ')
    .replaceAll(/&(lt|gt|quot|#39|amp);/gu, (_, name: string) => ENTITIES[name] ?? '')
    .replaceAll(/[\s\u200B]+/gu, ' ')
    .trim();

/** 1 ページを見出しごとに分ける。コードの例は、文が無いときだけ読む */
export function sectionsOf(file: string, html: string): Section[] {
  const page = file.replace(/\.html$/u, '');
  if (LEFT_OUT.has(translationOf(`${page}.md`)?.source.replace(/\.md$/u, '') ?? page)) return [];
  const from = html.search(/<main[^>]*>/u);
  const body = html.slice(Math.max(from, 0), html.indexOf('</main>'));
  const [, ...headings] = body.split(/(?=<h[1-6][^>]*? id="[^"]*")/u);
  const above: string[] = [];
  const path = page.replace(/(^|\/)index$/u, '$1');
  return headings.flatMap((part) => {
    const heading =
      /^<h(?<level>[1-6])[^>]*? id="(?<id>[^"]*)"[^>]*>(?<title>.*?)<\/h\k<level>>(?<rest>.*)$/su.exec(
        part,
      )?.groups;
    if (heading === undefined) return [];
    const { level = '', id = '', title = '', rest = '' } = heading;
    above.length = Math.min(above.length, Number(level) - 1);
    above[Number(level) - 1] = plain(title.replaceAll(/<a class="header-anchor".*?<\/a>/gsu, ''));
    const written = plain(rest.replaceAll(/<div class="language-.*?<\/pre>.*?<\/div>/gsu, ' '));
    // 飛んだ段（h2 の次が h4 など）は空いているので、filter が抜かす
    const titles = above.filter((text) => text !== '');
    return [{ path: `${path}#${id}`, titles, text: written === '' ? plain(rest) : written }];
  });
}
