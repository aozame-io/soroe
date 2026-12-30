/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/**
 * The changed lines of a docs page, as on GitHub. The build adds this file to the manager of a catalog
 * with a list of changes (src/server/config/addonEntries.ts).
 */
import { type ComponentChildren, useEffect, useState } from '#preact';
import { DiffViewer } from '#ui/diff';
import { UiProvider } from '#ui/jsx';

import { pageText } from '../../../shared/published/componentText';
import { currentLocale, t } from '../../common/i18n';
import { type DocsDiffProps, type MadePageProps, provideDocsDiff } from './docsChanges';

import s from './docsCompare.module.css';

/** The theme is Soroe's own, so the provider brings only the language. */
function Provided({ children }: { children: ComponentChildren }) {
  return (
    <UiProvider page={false} styles={false} locale={currentLocale()}>
      {children}
    </UiProvider>
  );
}

export function DocsDiff({ patch, actions }: DocsDiffProps) {
  return (
    <Provided>
      <DiffViewer patch={patch} actions={actions} defaultWrap />
    </Provided>
  );
}

/** Reads the files of the catalog at `base`. */
const filesOf =
  (base: string) =>
  async (path: string): Promise<string | undefined> => {
    const res = await fetch(`${base}/${path.split('/').map(encodeURIComponent).join('/')}`);
    return res.ok ? res.text() : undefined;
  };

type Texts = { before: string; after: string } | 'loading' | 'missing';

/** A catalog that cannot be read, or that has no manifest, has no text to compare. */
async function textsOf({ id, before }: MadePageProps): Promise<Texts> {
  try {
    const [old, now] = await Promise.all([
      pageText(id, filesOf(before)),
      pageText(id, filesOf('.')),
    ]);
    return old === undefined || now === undefined ? 'missing' : { before: old, after: now };
  } catch {
    return 'missing';
  }
}

function MadePage({ id, before }: MadePageProps) {
  const [texts, setTexts] = useState<Texts>('loading');
  useEffect(() => {
    let isGone = false;
    const show = async (): Promise<void> => {
      const found = await textsOf({ id, before });
      if (!isGone) setTexts(found);
    };
    void show();
    return () => {
      isGone = true;
    };
  }, [id, before]);
  const notice = {
    loading: t('Loading…'),
    missing: t(
      'One of the two catalogs has no description, props and code of this component to compare.',
    ),
    same: t(
      'The description, the props and the code of the stories have not changed. The other views show how the page looks.',
    ),
  };
  if (typeof texts === 'string' || texts.before === texts.after)
    return (
      <p class={s['notice']} role="status">
        {notice[typeof texts === 'string' ? texts : 'same']}
      </p>
    );
  return (
    <Provided>
      <DiffViewer
        before={texts.before}
        after={texts.after}
        language="markdown"
        label={t('Changed lines')}
        defaultWrap
      />
    </Provided>
  );
}

provideDocsDiff({
  patch: (props) => <DocsDiff {...props} />,
  madePage: (props) => <MadePage key={`${props.before} ${props.id}`} {...props} />,
});
