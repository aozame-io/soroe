/**
 * トップページの、Soroe の全体を 1 分ほどで紹介する動画（docs/images/demo/about.mp4 と、訳の同じ名前）。
 * 押すまでは画面写真だけを出し、動画は読み込まない。
 */
import { useData, withBase } from 'vitepress';
import { defineComponent, h, nextTick, ref, watch } from 'vue';

import dark from '../../../docs/images/showcase-dark.png';
import light from '../../../docs/images/showcase-light.png';
import { ENGLISH, LOCALES } from '../../locales';
import { DEMO_DIR } from '../../meta';

/** `../../../docs/images/demo/about.mp4` か `../../../docs/images/<言語>/demo/about.mp4` → 動画の URL */
const VIDEOS = import.meta.glob<string>('../../../docs/images/**/demo/about.mp4', {
  eager: true,
  import: 'default',
});

export const Overview = defineComponent(() => {
  const { localeIndex } = useData();
  const playing = ref(false);
  const video = ref<HTMLVideoElement>();
  // 言語を切り替えたら、その言語の動画を初めから見られるように、画面写真に戻す
  watch(localeIndex, () => {
    playing.value = false;
  });
  const play = async (): Promise<void> => {
    playing.value = true;
    await nextTick();
    // 押したボタンが無くなるので、キーボードの位置を動画に移す
    video.value?.focus();
    // 声の入った動画は、autoplay だけでは始まらないブラウザ（Safari）がある。始まらなくても、再生のボタンは残る
    await video.value?.play().catch(() => undefined);
  };
  return () => {
    const code = localeIndex.value;
    const locale = LOCALES[code];
    const { alt, open, watch: label, more } = (locale ?? ENGLISH).screenshot;
    const base = locale === undefined ? '' : `${code}/`;
    return h('div', { class: 'soroe-shot' }, [
      playing.value
        ? h('video', {
            ref: video,
            src: VIDEOS[`../../../docs/images/${base}demo/about.mp4`],
            controls: true,
            width: 1280,
            height: 720,
            playsinline: true,
            'aria-label': label,
          })
        : h('button', { type: 'button', class: 'soroe-shot-play', onClick: play }, [
            h('img', { class: 'soroe-shot-light', src: light, alt, width: 1280, height: 800 }),
            h('img', { class: 'soroe-shot-dark', src: dark, alt, width: 1280, height: 800 }),
            h('span', { class: 'soroe-shot-label' }, label),
          ]),
      h('p', { class: 'soroe-shot-links' }, [
        h('a', { href: withBase(`/${base}get-started/video-tour`) }, more),
        h('a', { href: withBase(`/${DEMO_DIR}/showcase/`), target: '_self' }, open),
      ]),
    ]);
  };
});
