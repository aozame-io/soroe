/**
 * 検索の窓に足す「意味の近いページ」。言葉の結果（VitePress の検索）はそのまま動き、待たせない。
 * VitePress の窓には差し込み口が無いので、開いたのを見つけて結果の一覧の隣に置く。
 */
import { useData, withBase } from 'vitepress';
import {
  computed,
  defineComponent,
  h,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  Teleport,
} from 'vue';

import { wordsComeFirst } from '../../../packages/addon-semantic-search/src/order';
import { ENGLISH, LOCALES } from '../../locales';
import type { Answer, Ask, ShownSection } from '../../search/files';

/** VitePress の検索が打ち終わりを待つ長さと同じ */
const WAIT = 200;
/** 言葉の結果がこれより少なければ、言葉が上のときも下に足す */
const FEW = 5;
/** 後から上に入って行がずれたとき、押し間違えないよう、少しの間だけ押せなくする */
const GUARD = 400;
const ACTIVE = 'aria-activedescendant';

type Found = { query: string; sections: ShownSection[] };
type Box = { shell: Element; input: HTMLInputElement; words: Element; host: HTMLElement };

/** 送る量を減らす設定か、とても遅い回線 */
function savesData(): boolean {
  const { connection } = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  return connection?.saveData === true || (connection?.effectiveType ?? '').endsWith('2g');
}

export const MeaningResults = defineComponent(() => {
  const { localeIndex } = useData();
  const labels = computed(() => (LOCALES[localeIndex.value] ?? ENGLISH).near);

  const box = shallowRef<Box>();
  const query = ref('');
  /** 言葉の結果の見出し。画面に出ている順 */
  const headings = shallowRef<string[]>([]);
  const found = shallowRef<Found>();
  const state = ref<'waiting' | 'loading' | 'ready' | 'failed'>('waiting');
  /** 矢印キーで選んでいる行。-1 なら言葉の結果のほう */
  const picked = ref(-1);

  const isWordsFirst = computed(() =>
    wordsComeFirst(found.value?.query ?? query.value, headings.value.slice(0, FEW)),
  );
  const isShown = computed(
    () =>
      query.value !== '' &&
      state.value !== 'failed' &&
      (!isWordsFirst.value || headings.value.length < FEW),
  );
  const rows = computed(() => (isShown.value ? (found.value?.sections ?? []) : []));

  let worker: Worker | undefined;
  let asked = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  /** 読み上げに、選んでいる行を伝える。VitePress も同じ属性を書くので、変わるたびに直す */
  const describe = (): void => {
    const { input, words } = box.value ?? {};
    const word = words?.querySelector('[role="option"][aria-selected="true"]')?.id;
    const id = picked.value >= 0 ? `soroe-near-${picked.value}` : word;
    if (id === undefined) input?.removeAttribute(ACTIVE);
    else if (input?.getAttribute(ACTIVE) !== id) input?.setAttribute(ACTIVE, id);
  };
  const pick = (index: number): void => {
    picked.value = index;
    describe();
  };

  /** 結果の置き場所を、言葉の結果の上か下に決める */
  const place = (): void => {
    const { host, words } = box.value ?? {};
    if (host === undefined || words === undefined) return;
    if (isWordsFirst.value && host.previousElementSibling !== words) words.after(host);
    else if (!isWordsFirst.value && host.nextElementSibling !== words) words.before(host);
  };

  const ask = (): void => {
    if (worker === undefined || query.value === '') return;
    asked += 1;
    const next: Ask = { id: asked, locale: localeIndex.value, query: query.value };
    // oxlint-disable-next-line unicorn/require-post-message-target-origin -- worker の postMessage には宛先が無い
    worker.postMessage(next);
  };

  const show = ({ data }: MessageEvent<Answer>): void => {
    if (data.type === 'failed') {
      state.value = 'failed';
      pick(-1);
      return;
    }
    const wasLoading = state.value !== 'ready';
    state.value = 'ready';
    if (data.id !== asked) return;
    found.value = { query: query.value, sections: data.sections };
    place();
    // 上に出たら、いちばん上の行を選んでおく。後から入ったときは、見ている人の選びを動かさない
    pick(!wasLoading && isShown.value && !isWordsFirst.value ? 0 : -1);
    if (!wasLoading || !isShown.value) return;
    const shell = box.value?.shell;
    shell?.classList.add('soroe-near-arrived');
    setTimeout(() => {
      shell?.classList.remove('soroe-near-arrived');
    }, GUARD);
  };

  const start = (): void => {
    if (worker !== undefined) return;
    state.value = 'loading';
    worker = new Worker(new URL('../../search/worker.ts', import.meta.url), { type: 'module' });
    worker.addEventListener('message', show);
    worker.addEventListener('error', () => {
      state.value = 'failed';
    });
    ask();
  };

  const sync = (): void => {
    const { input, words } = box.value ?? {};
    if (input === undefined || words === undefined) return;
    headings.value = Array.from(
      words.querySelectorAll('.result'),
      (row) => row.getAttribute('aria-label') ?? '',
    );
    const typed = input.value.trim();
    if (typed !== query.value) {
      query.value = typed;
      clearTimeout(timer);
      if (typed === '') {
        found.value = undefined;
        pick(-1);
      } else timer = setTimeout(ask, WAIT);
    }
    place();
  };

  const close = (): void => {
    box.value?.shell.parentElement?.querySelector<HTMLElement>('.backdrop')?.click();
  };

  /** 上下のキーと Enter で、言葉の結果と続けて選べるようにする */
  const onKeydown = (event: KeyboardEvent): void => {
    const last = rows.value.length - 1;
    const current = box.value;
    if (event.isComposing || last < 0 || current === undefined) return;
    const words = [...current.words.querySelectorAll('.result')];
    const word = words.findIndex((row) => row.classList.contains('selected'));
    const isUp = event.key === 'ArrowUp';
    const isDown = event.key === 'ArrowDown';
    if (event.key === 'Enter' && picked.value >= 0) {
      if (event.target !== current.input) return;
      current.host.querySelectorAll('a')[picked.value]?.click();
    } else if (picked.value >= 0 && (isUp || isDown)) {
      const next = picked.value + (isUp ? -1 : 1);
      // 端まで来たら、言葉の結果に移る。そちらの選びは、いつも隣の端に残っている
      if (next >= 0 && next <= last) pick(next);
      else if (words.length === 0) pick(next < 0 ? last : 0);
      else {
        pick(-1);
        const edge = isUp ? words.at(-1) : words[0];
        edge?.dispatchEvent(new FocusEvent('focusin'));
        edge?.scrollIntoView({ block: 'nearest' });
      }
    } else if (isUp && word <= 0) pick(last);
    else if (isDown && word === words.length - 1) pick(0);
    else return;
    event.preventDefault();
    event.stopPropagation();
  };

  let results: MutationObserver | undefined;
  let active: MutationObserver | undefined;
  const open = (element: Element): void => {
    const shell = element.querySelector('.shell');
    const input = element.querySelector<HTMLInputElement>('.search-input');
    const words = element.querySelector('.results');
    if (shell === null || input === null || words === null) return;
    const host = document.createElement('div');
    host.className = 'soroe-near-host';
    words.before(host);
    box.value = { shell, input, words, host };
    input.addEventListener('input', sync);
    input.addEventListener('keydown', onKeydown);
    words.addEventListener('mousemove', () => {
      if (picked.value >= 0) pick(-1);
    });
    results = new MutationObserver(() => {
      // 言葉の検索の索引と取り合わないよう、言葉の結果が一度出てから取り始める
      if (!savesData()) start();
      sync();
    });
    results.observe(words, { childList: true, subtree: true });
    active = new MutationObserver(describe);
    active.observe(input, { attributeFilter: [ACTIVE] });
    sync();
    // 前に開いたときの言葉は、VitePress が後から入れる
    void nextTick(sync);
  };
  const forget = (): void => {
    results?.disconnect();
    active?.disconnect();
    clearTimeout(timer);
    box.value = undefined;
    query.value = '';
    found.value = undefined;
    headings.value = [];
    picked.value = -1;
  };

  let boxes: MutationObserver | undefined;
  onMounted(() => {
    boxes = new MutationObserver(() => {
      const element = document.querySelector('body > .VPLocalSearchBox');
      if (element === null && box.value !== undefined) forget();
      else if (element !== null && box.value === undefined) open(element);
    });
    boxes.observe(document.body, { childList: true });
  });
  onBeforeUnmount(() => {
    boxes?.disconnect();
    forget();
    worker?.terminate();
  });

  const row = ({ path, titles }: ShownSection, index: number) =>
    h(
      'li',
      {
        key: path,
        id: `soroe-near-${index}`,
        role: 'option',
        'aria-selected': picked.value === index,
      },
      h(
        'a',
        {
          href: withBase(`/${path}`),
          class: ['soroe-near-row', { selected: picked.value === index }],
          onMouseenter: () => {
            pick(index);
          },
          onFocus: () => {
            pick(index);
          },
          onClick: (event: MouseEvent) => {
            // 新しいタブで開くときは、窓を残す
            if (!event.ctrlKey && !event.metaKey && !event.shiftKey) close();
          },
        },
        titles.map((title) => h('span', title)),
      ),
    );

  return () => {
    const { host } = box.value ?? {};
    if (host === undefined) return null;
    const text = labels.value;
    const content = () => {
      if (!isShown.value) return null;
      if (state.value === 'waiting') {
        if (!savesData()) return null;
        return h('button', { type: 'button', class: 'soroe-near-load', onClick: start }, text.load);
      }
      return h('section', { class: ['soroe-near', { 'is-picked': picked.value >= 0 }] }, [
        h('p', { id: 'soroe-near-title', class: 'soroe-near-title' }, [
          text.title,
          state.value === 'loading' ? h('span', { role: 'status' }, text.loading) : null,
        ]),
        rows.value.length === 0
          ? null
          : h(
              'ul',
              { role: 'listbox', 'aria-labelledby': 'soroe-near-title' },
              rows.value.map(row),
            ),
      ]);
    };
    return h(Teleport, { to: host }, [content()]);
  };
});
