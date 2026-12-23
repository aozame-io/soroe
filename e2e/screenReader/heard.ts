/**
 * 読み上げの試験の共通部品。spec は `test` と `expect` をここから読む。
 *
 * OS の読み上げソフト（Windows は NVDA、macOS は VoiceOver、Linux は Orca）を Guidepup が起こし、`heard` が
 * 「この操作のあとに、この言葉が読まれたか」を待つ。読み方（語の順番、役割の呼び方）はソフトごとに違うので、
 * 試験が待つのは、3 つのどれでも読まれるはずの言葉（名前と、状態の語）だけにする。
 *
 * 読まれた文は、Guidepup の記録（`spokenPhraseLog`）と「最後に読んだ文」（`lastSpokenPhrase`）の両方から集める。
 * VoiceOver の記録は Guidepup の命令のあとにしか増えないので、Playwright で動かしたあとは後者でしか拾えない。
 */
import { screenReaderTest } from '@guidepup/playwright';
import { expect } from '@playwright/test';

export { expect } from '@playwright/test';

/** 1 つの言葉が読まれるまで待つ長さ。読み上げは、前の文を読み終えてから次を読む */
const WAIT = 15_000;

export type Heard = {
  /**
   * `action` をしてから、`words` の全部が読まれるまで待つ。読まれなければ、その間に読まれた文を添えて落ちる。
   * 見るのは `action` より後に読まれた文だけ。
   */
  after: (action: () => Promise<unknown>, ...words: RegExp[]) => Promise<void>;
};

export const test = screenReaderTest.extend<{ heard: Heard }>({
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
      after: async (action, ...words) => {
        await listen();
        const from = all.length;
        all.push(`--- ${words.map(String).join(' ')}`);
        await action();
        await expect
          .poll(
            async () => {
              await listen();
              const said = all.slice(from + 1).join('\n');
              return words.filter((word) => !word.test(said)).map(String);
            },
            { timeout: WAIT, message: `not heard. Spoken:\n${all.slice(from + 1).join('\n')}` },
          )
          .toEqual([]);
      },
    });
    await listen().catch(() => undefined);
    await testInfo.attach('spoken.txt', { body: all.join('\n'), contentType: 'text/plain' });
  },
});
