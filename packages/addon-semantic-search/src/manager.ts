/** The addon's UI half: a section of the search window with what is near in meaning. */
import { experimental_setSearchSource } from '@soroe/soroe/manager';

import type { Finding } from './findings';
import { wordsComeFirst } from './order';
import { type Answer, type Ask, FOLDER, WORKER_FILE } from './shared';
import { t } from './texts';

/** Asked to save data, or on a very slow line: nobody is made to download the model. */
function savesData(): boolean {
  const { connection } = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  return connection?.saveData === true || (connection?.effectiveType ?? '').endsWith('2g');
}

type Waiting = {
  resolve: (findings: readonly Finding[]) => void;
  reject: (error: Error) => void;
};

let worker: Worker | undefined;
let waiting = new Map<number, Waiting>();
let asked = 0;

function stop(error: string): void {
  worker?.terminate();
  worker = undefined;
  waiting.forEach(({ reject }) => {
    reject(new Error(error));
  });
  waiting = new Map();
}

function start(): Worker {
  const made = new Worker(new URL(FOLDER + WORKER_FILE, document.baseURI), { type: 'module' });
  made.addEventListener('message', ({ data }: MessageEvent<Answer>) => {
    if ('error' in data) {
      stop(data.error);
      return;
    }
    waiting.get(data.id)?.resolve(data.findings);
    // Earlier questions are not answered: nobody looks at them any more
    waiting = new Map([...waiting].filter(([id]) => id > data.id));
  });
  made.addEventListener('error', ({ message }) => {
    stop(message);
  });
  return made;
}

if (!savesData()) {
  experimental_setSearchSource({
    title: () => t('Near in meaning'),
    loading: () => t('Getting ready…'),
    isFirst: (query, titles) => !wordsComeFirst(query, titles),
    find: (query) => {
      worker ??= start();
      asked += 1;
      const ask: Ask = { id: asked, query };
      const { promise, resolve, reject } = Promise.withResolvers<readonly Finding[]>();
      waiting.set(ask.id, { resolve, reject });
      // oxlint-disable-next-line unicorn/require-post-message-target-origin -- worker の postMessage には宛先が無い
      worker.postMessage(ask);
      return promise;
    },
    // The next question reads the new files
    refresh: () => {
      stop('the catalog changed');
    },
  });
}
