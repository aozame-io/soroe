/** The indexer of `*.svelte` files listed in `stories`: built in with the Svelte renderer. */
import type { Indexer } from '../../shared/options/define';
import { SVELTE_CSF_TAG } from '../../story/svelteCsf/names';

export const svelteIndexer: Indexer = {
  test: /\.svelte$/u,
  async createIndex(fileName, { makeTitle }) {
    // oxlint-disable-next-line typescript/no-deprecated -- 呼ぶのは modern: true の版。重なった宣言の 1 つが非推奨なだけ
    const [code, { parse }, { parseSvelteStories }, { allTags }] = await Promise.all([
      Bun.file(fileName).text(),
      import('svelte/compiler'),
      import('./parse'),
      import('./story'),
    ]);
    const found = parseSvelteStories(code, fileName, parse);
    if (found === undefined)
      throw new Error(
        "no `import { defineMeta } from '@soroe/soroe/svelte'` in <script module>, nor a preview file to call `preview.meta()` on",
      );
    const { meta, stories } = found;
    const title = makeTitle(meta.title);
    return stories.map((s) => ({
      type: 'story',
      exportName: s.exportName,
      name: s.name,
      title,
      metaId: meta.id,
      tags: [...meta.tags, ...allTags(s, stories), SVELTE_CSF_TAG],
      metaTags: [...meta.tags, SVELTE_CSF_TAG],
    }));
  },
};
