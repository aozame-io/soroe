/** Soroe UI のガイドの、動く見本（`live` と書いたコードの上に site/ui/markdown.ts が置く）。高さと明暗をページに合わせる */
import { useData, withBase } from 'vitepress';
import { defineComponent, h, onBeforeUnmount, onMounted, ref, watch } from 'vue';

import { ENGLISH, LOCALES, translationOf } from '../../locales';

/** site/ui/markdown.ts の EXAMPLES_DIR と同じ（あちらは node の部品を読むので、ブラウザーでは読めない） */
const DIR = 'ui-examples';

export const UiExample = defineComponent(
  (props: { show: string; height: number }) => {
    const { isDark, page } = useData();
    const frame = ref<HTMLIFrameElement>();
    const src = ref<string>();
    const content = ref(0);
    const theme = (): string => (isDark.value ? 'dark' : 'light');
    let resized: ResizeObserver | undefined;

    onMounted(() => {
      // 明暗はブラウザーで初めて分かる。後から変わったときは、読み直さずに中の印だけ変える
      src.value = `${withBase(`/${DIR}/`)}?show=${props.show}&theme=${theme()}`;
    });
    onBeforeUnmount(() => resized?.disconnect());
    watch(isDark, () => {
      const root = frame.value?.contentDocument?.documentElement;
      if (root !== undefined) root.dataset['soroeTheme'] = theme();
    });
    const onLoad = (): void => {
      const body = frame.value?.contentDocument?.body;
      if (body === undefined) return;
      resized?.disconnect();
      resized = new ResizeObserver(() => {
        content.value = body.offsetHeight;
      });
      resized.observe(body);
      body.ownerDocument.documentElement.dataset['soroeTheme'] = theme();
    };
    return () => {
      const labels = LOCALES[translationOf(page.value.relativePath)?.code ?? ''] ?? ENGLISH;
      const name = props.show.slice(props.show.lastIndexOf('-') + 1);
      return h('iframe', {
        ref: frame,
        class: 'soroe-example',
        src: src.value,
        title: labels.ui.example.replace('{name}', name),
        loading: 'lazy',
        style: { height: `${String(Math.max(content.value, props.height, 64) + 2)}px` },
        onLoad,
      });
    };
  },
  { props: ['show', 'height'] },
);
