/**
 * 題名の横の「ページをコピー」。画面の文字ではなく、コードと表の入った Markdown（site/llms.ts）を AI に渡すためのボタン。
 * Markdown はビルドの最後に置くので（scripts/site.ts）、`site:dev` ではコピーできない。
 */
import { useData, withBase } from 'vitepress';
import { computed, defineComponent, h, onBeforeUnmount, onMounted, ref, watch } from 'vue';

import { ENGLISH, LOCALES } from '../../locales';

/** 印を出しておく長さ */
const SHOWN = 2500;

async function read(url: string): Promise<Blob> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(String(response.status));
  return new Blob([await response.text()], { type: 'text/plain' });
}

/** 読み終わる前に渡す。Safari は、待ったあとの書き込みを、押したものと見なさない */
const copyPage = (url: string): Promise<void> =>
  navigator.clipboard.write([new ClipboardItem({ 'text/plain': read(url) })]);

export const PageCopy = defineComponent(() => {
  const { page, localeIndex } = useData();
  const href = computed(() => withBase(`/${page.value.relativePath}`));
  const root = ref<HTMLElement>();
  const more = ref<HTMLButtonElement>();
  const isOpen = ref(false);
  const state = ref<'copied' | 'refused'>();
  let timer: ReturnType<typeof setTimeout> | undefined;

  const show = (next: 'copied' | 'refused' | undefined): void => {
    clearTimeout(timer);
    state.value = next;
    if (next === 'copied') timer = setTimeout(() => show(undefined), SHOWN);
  };
  const close = (): void => {
    isOpen.value = false;
  };
  const run = async (copy: () => Promise<void>): Promise<void> => {
    const from = href.value;
    close();
    show(undefined);
    let result: 'copied' | 'refused' = 'copied';
    try {
      await copy();
    } catch {
      result = 'refused';
    }
    // 待つ間に、ほかのページへ移った
    if (from === href.value) show(result);
  };
  const closeOutside = ({ target }: Event): void => {
    if (target instanceof Node && root.value?.contains(target) !== true) close();
  };

  watch(href, () => {
    close();
    show(undefined);
  });
  onMounted(() => {
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
  });
  onBeforeUnmount(() => {
    clearTimeout(timer);
    document.removeEventListener('pointerdown', closeOutside);
    document.removeEventListener('focusin', closeOutside);
  });

  const onKeydown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || !isOpen.value) return;
    close();
    // 開いていた項目が消えるので、キーボードの位置をボタンに戻す
    more.value?.focus();
  };

  return () => {
    const words = (LOCALES[localeIndex.value] ?? ENGLISH).pageCopy;
    return h('div', { ref: root, class: 'soroe-page-copy', onKeydown }, [
      h('div', { class: 'soroe-page-copy-buttons' }, [
        h(
          'button',
          {
            type: 'button',
            class: ['soroe-page-copy-main', { 'is-copied': state.value === 'copied' }],
            onClick: () => run(() => copyPage(href.value)),
          },
          words.copy,
        ),
        h('button', {
          ref: more,
          type: 'button',
          class: 'soroe-page-copy-more',
          'aria-label': words.more,
          'aria-expanded': isOpen.value,
          onClick: () => {
            // 前の知らせは、メニューと同じ所に出ている
            show(undefined);
            isOpen.value = !isOpen.value;
          },
        }),
      ]),
      isOpen.value
        ? h('ul', { class: 'soroe-page-copy-menu' }, [
            h('li', [
              // VitePress のページではないので、サイト内の画面遷移に乗せない
              h('a', { href: href.value, target: '_self' }, words.open),
            ]),
            h('li', [
              h(
                'button',
                {
                  type: 'button',
                  onClick: () => {
                    more.value?.focus();
                    return run(() =>
                      navigator.clipboard.writeText(new URL(href.value, location.href).href),
                    );
                  },
                },
                words.link,
              ),
            ]),
          ])
        : undefined,
      h(
        'p',
        { role: 'status', class: 'soroe-page-copy-status' },
        state.value === undefined ? '' : words[state.value],
      ),
    ]);
  };
});
