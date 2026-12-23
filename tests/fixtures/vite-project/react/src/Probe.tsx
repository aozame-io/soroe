import '@/box.scss';
import { builtBy } from 'virtual:build-info';
import CheckIcon from '~icons/lucide/check';
import pageA from '~only-vite/a';

import note from '@/note.md?raw';

import DoubleWorker from './double?worker';
import dotUrl from './icons/dot.svg';
import Dot from './icons/dot.svg?react';

import styles from './Title.module.css';
import css from './Title.module.css?inline';

const eager = import.meta.glob('./pages/*.ts', { eager: true, import: 'default' });
const lazy = import.meta.glob(['./pages/*.ts', '!**/b.ts']);

/** One row for each thing that only Vite's config or Vite itself gives. `useState` is auto-imported. */
export function Probe() {
  const rows: Record<string, unknown> = {
    virtual: builtBy,
    alias: pageA.name,
    raw: note.trim(),
    asset: dotUrl.includes('svg'),
    env: import.meta.env.VITE_API,
    envOfMode: import.meta.env.VITE_OF_MODE ?? 'none',
    define: `${__APP_VERSION__} ${__FROM_ENV__}`,
    transform: __REPLACED__,
    eager: JSON.stringify(eager),
    lazy: Object.keys(lazy).join(),
    camelCase: styles.myTitle !== undefined,
    inline: css.includes('font-weight'),
  };
  return (
    <div>
      <h1 className={`${styles.myTitle} text-brand p-4`}>Probe</h1>
      <p className="box">box</p>
      <Dot data-testid="svgr" width={20} />
      <CheckIcon data-testid="icon" />
      <ul>
        {Object.entries(rows).map(([name, value]) => (
          <li key={name} data-testid={name}>
            {String(value)}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Workers() {
  const [answers, setAnswers] = useState<number[]>([]);
  useEffect(() => {
    const workers = [
      new DoubleWorker(),
      new Worker(new URL('./double.ts', import.meta.url), { type: 'module' }),
    ];
    workers.forEach((worker, i) => {
      worker.onmessage = (e) => setAnswers((before) => [...before, e.data]);
      worker.postMessage(i + 1);
    });
    return () => workers.forEach((worker) => worker.terminate());
  }, []);
  return <output>{answers.toSorted().join()}</output>;
}
