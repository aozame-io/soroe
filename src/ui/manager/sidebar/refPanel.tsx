/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
import { Empty, Link } from '#ui/jsx';

import type { RefEntry } from '../../../shared/options/refs';
import { t } from '../../common/i18n';

/** The addon panel for an entry of a composed catalog: controls etc. live in that catalog. */
export function RefPanel({ entry }: { entry: RefEntry }) {
  const params = new URLSearchParams({ path: `/${entry.type}/${entry.id}` });
  return (
    <Empty>
      <p>
        {t(
          entry.type === 'docs'
            ? 'This page comes from “{title}”.'
            : 'This story comes from “{title}”.',
          { title: entry.ref.title },
        )}
      </p>
      <Link href={`${entry.ref.url}/?${params.toString()}`} target="_blank" rel="noopener">
        {t('Open it in its own catalog to use the addons')}
      </Link>
    </Empty>
  );
}
