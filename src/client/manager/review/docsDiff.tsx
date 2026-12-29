/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/**
 * The changed lines of a docs page, as on GitHub. The build adds this file to the manager of a catalog
 * with a list of changes (src/config/addonEntries.ts).
 */
import { DiffViewer } from '#ui/diff';
import { UiProvider } from '#ui/jsx';

import { currentLocale } from '../../i18n';
import { type DocsDiffProps, provideDocsDiff } from './docsChanges';

export function DocsDiff({ patch, actions }: DocsDiffProps) {
  // The theme is Soroe's own, so the provider brings only the language
  return (
    <UiProvider page={false} styles={false} locale={currentLocale()}>
      <DiffViewer patch={patch} actions={actions} defaultWrap />
    </UiProvider>
  );
}

provideDocsDiff((props) => <DocsDiff {...props} />);
