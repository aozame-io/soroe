/**
 * 読み上げの試験の共通部品。spec は `test` と `expect` をここから読む。
 *
 * OS の読み上げソフト（Windows は NVDA、macOS は VoiceOver、Linux は Orca）を Guidepup が起こし、`heard` が
 * 「この操作のあとに、この言葉が読まれたか」を待つ。読み方（語の順番、役割の呼び方）はソフトごとに違うので、
 * 試験が待つのは、3 つのどれでも読まれるはずの言葉（名前と、状態の語）だけにする。
 *
 * **キーは Playwright ではなく読み上げソフトを通して押す**（`screenReader.press`・`heard.keyTo`）。Playwright で
 * フォーカスを動かしても、VoiceOver と Orca は何も読まなかった（PR 372 の 1 回目）。Playwright に任せるのは、
 * ページを開くことと、フォーカスがどこにあるかを見ることだけ。
 *
 * 読まれた文は、Guidepup の記録（`spokenPhraseLog`）と「最後に読んだ文」（`lastSpokenPhrase`）の両方から集める。
 */
import { screenReaderTest } from '@guidepup/playwright';
import { expect, type Locator } from '@playwright/test';

export { expect } from '@playwright/test';

/** 1 つの言葉が読まれるまで待つ長さ。読み上げは、前の文を読み終えてから次を読む */
const WAIT = 15_000;

/** 目当ての所までキーを押す回数の上限。届かなければ、キーがブラウザに届いていないか、並びが変わっている */
const MAX_KEYS = 30;

export type Heard = {
  /**
   * `to` にフォーカスが来るまで、`key`（既定は Tab）を**読み上げソフトを通して**押す。OS のキー入力なので、
   * 使う人が押すのと同じ道を通り、読み上げソフトがフォーカスの移動を読む。
   */
  keyTo: (to: Locator, key?: string) => Promise<void>;
  /**
   * `action` をしてから、`words` の全部が読まれるまで待つ。読まれなければ、その間に読まれた文を添えて落ちる。
   * 見るのは `action` より後に読まれた文だけ。
   */
  after: (action: () => Promise<unknown>, ...words: RegExp[]) => Promise<void>;
  /**
   * `ms` のあいだ、何もしないで聞く。操作よりあとに来る知らせ（返事など）を聞くときに使う。
   *
   * Guidepup が記録するのは、キーを押してから、最後の文の 1 秒後まで。そのあとに読まれた文は、読まれていても
   * 記録に残らない（チャットの返事がこれで落ちた）。なので、画面では何も起きない Shift を押して聞き直す。
   */
  wait: (ms: number) => Promise<void>;
};

export const test = screenReaderTest.extend<{ heard: Heard }>({
  // 読み終えるまで待って、その間の文を全部記録する（既定は最初の 1 文だけ。あとから来るトーストを拾えない）
  screenReaderStartOptions: { capture: true },
  heard: async ({ screenReader }, provide, testInfo) => {
    const all: string[] = [];
    let seen = 0;
    let last = '';
    const listen = async (): Promise<void> => {
      const log = await screenReader.spokenPhraseLog();
      // 記録は消されることがある（navigateToWebContent が入れ替える）
      if (log.length < seen) seen = 0;
      all.push(...log.slice(seen));
      seen = log.length;
      const phrase = await screenReader.lastSpokenPhrase();
      if (phrase !== '' && phrase !== last && phrase !== all.at(-1)) all.push(phrase);
      last = phrase;
    };
    await provide({
      keyTo: async (to, key = 'Tab') => {
        // evaluateAll は待たない。目当てが今は画面に無くてもよい（検索欄にいる間、サイドバーの木は消える）。
        // hasFocus も見る: フォーカスがブラウザーのツールバーへ出ても、activeElement は元のまま残る
        const isThere = (): Promise<boolean> =>
          to.evaluateAll(
            (els) => document.hasFocus() && els.some((el) => el === document.activeElement),
          );
        /* oxlint-disable eslint/no-await-in-loop -- キーは 1 つずつ順に押す */
        // oxlint-disable-next-line no-restricted-syntax -- キーは 1 つずつ順に押し、届いたら抜ける
        for (let i = 0; i < MAX_KEYS; i += 1) {
          if (await isThere()) return;
          await screenReader.press(key);
        }
        /* oxlint-enable eslint/no-await-in-loop */
        throw new Error(`${key} ${String(MAX_KEYS)} times did not move the focus to ${String(to)}`);
      },
      after: async (action, ...words) => {
        await listen();
        const from = all.length;
        all.push(`--- ${words.map(String).join(' ')}`);
        await action();
        const missing = async (): Promise<string[]> => {
          await listen();
          const said = all.slice(from + 1).join('\n');
          return words.filter((word) => !word.test(said)).map(String);
        };
        await expect
          .poll(missing, { timeout: WAIT })
          .toEqual([])
          .catch(() => {
            throw new Error(
              `not heard: ${words.map(String).join(' ')}\nheard instead:\n${all.slice(from + 1).join('\n')}`,
            );
          });
      },
      wait: async (ms) => {
        // NVDA は、キーを押す前に声を止めるので、押し直すたびに聞き逃す。1 回だけ押して長く待つ
        if (screenReader.name === 'NVDA') {
          await screenReader.press('Shift', { captureOptions: { initialTimeout: ms } });
          return;
        }
        // ほかは待つ長さを変えられないので、時間が来るまで押し直す
        const end = Date.now() + ms;
        // oxlint-disable-next-line no-restricted-syntax, eslint/no-await-in-loop -- 時間が来るまで、1 回ずつ順に押し直す
        while (Date.now() < end) await screenReader.press('Shift');
      },
    });
    await listen().catch(() => undefined);
    // CI の記録でも読めるように、読まれた文を全部出す（成果物を開かなくても、何が読まれたかが分かる）
    console.error(`\n[${screenReader.name}] ${testInfo.title}\n${all.join('\n')}\n`);
    await testInfo.attach('spoken.txt', { body: all.join('\n'), contentType: 'text/plain' });
  },
});
