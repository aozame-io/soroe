/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
import type { Icon } from '#ui/icons';
import { MenuItem } from '#ui/jsx';

import { t } from '../../common/i18n';
import type { App } from '../app';
import type { TestScope } from '../testing/testScope';
import { TestView } from '../testing/testView';

import s from './rowMenu.module.css';

export type RowMenuItem = {
  title: string;
  icon: Icon;
  run: () => void;
  keys?: string | undefined;
};

type RowMenuProps = {
  app: App;
  items: RowMenuItem[];
  /** The stories that "Run component tests" at the top is for. */
  scope: TestScope | undefined;
  close: () => void;
};

/** What the ⋯ menu of a sidebar row shows (./rowMenu.ts). */
export function RowMenu({ app, items, scope, close }: RowMenuProps) {
  const entries = items.map(({ run, icon: Drawing, ...item }) => (
    <MenuItem
      key={item.title}
      {...item}
      icon={<Drawing />}
      onClick={() => {
        close();
        run();
      }}
    />
  ));
  if (scope === undefined) return entries;
  return (
    <>
      <div class={s['test-section']} role="group" aria-label={t('Component tests')}>
        <TestView app={app} scope={scope} />
      </div>
      {entries.length === 0 ? null : (
        <div role="menu" aria-label={t('Context menu')}>
          {entries}
        </div>
      )}
    </>
  );
}
