/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
import { t } from '../../common/i18n';

/** Over the canvas while the dev server cannot read some of the stories. */
export function IndexErrors({ errors }: { errors: string[] }) {
  return (
    <>
      <strong>{t('Story index failed')}</strong>
      <pre>{errors.join('\n\n')}</pre>
    </>
  );
}
