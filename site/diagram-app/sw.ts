/**
 * 図のアプリの最後のサービスワーカー。前のものはページもキャッシュから返すので、これに替わるまで案内（index.html）が出ない。
 *
 * ページはネットワークから読ませる。開いたままのアプリがあとから読む部品（数式など）は、編集中の図を失わせないように、
 * 前のキャッシュから返す。キャッシュとこのワーカーは、案内のページが片づける。
 */
type Asked = Event & { request: Request; respondWith: (answer: Promise<Response>) => void };
// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- サービスワーカーの型は、ページの型と一緒には使えない
const worker = globalThis as unknown as {
  addEventListener: ((name: 'install', listener: () => void) => void) &
    ((name: 'fetch', listener: (event: Asked) => void) => void);
  skipWaiting: () => Promise<void>;
};

const answer = async (request: Request): Promise<Response> =>
  (await caches.match(request, { ignoreSearch: true })) ?? fetch(request);

worker.addEventListener('install', () => {
  void worker.skipWaiting();
});
worker.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method === 'GET' && request.mode !== 'navigate') event.respondWith(answer(request));
});
