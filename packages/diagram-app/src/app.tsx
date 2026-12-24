/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { mathjax } from '@soroe/diagram/math';
import { DiagramEditor } from '@soroe/diagram/preact';
import { Button, ConfirmDialog, Notice, UiProvider, ja, zhHans } from '@soroe/ui/preact';

import { useEffect, useState } from '#jsx';

import { platform, type InstallOffer } from './platform';
import type { Session } from './session';
import type { Language, Words } from './words';

import s from './app.module.css';

export type AppProps = { language: Language; words: Words; session: Session };

/** What the parts of Soroe UI say themselves, such as the name of a button that closes. */
const WORDS = { ja, 'zh-Hans': zhHans };
const QUESTION = 'question';

/** The keys of the file buttons, also while the focus is outside the drawing. */
function onKey(session: Session, event: KeyboardEvent): void {
  // On the drawing the editor has saved already
  if (event.defaultPrevented || event.altKey || !(event.ctrlKey || event.metaKey)) return;
  const key = event.key.toLowerCase();
  if (key === 's') void (event.shiftKey ? session.saveAs() : session.save());
  else if (key === 'o' && !event.shiftKey) session.open();
  else return;
  event.preventDefault();
}

/** The app: the name of the file and what is done with it, above the editor. */
export function App({ language, words, session }: AppProps) {
  const [state, setState] = useState(session.state());
  const [offer, setOffer] = useState<InstallOffer | undefined>(undefined);
  const { name, opened, edited, question, failed } = state;
  const title = name ?? words.untitled;

  useEffect(() => {
    document.title = `${edited ? '• ' : ''}${title} – ${words.app}`;
  }, [edited, title, words]);
  useEffect(() => {
    session.watch(setState);
    const keys = (event: KeyboardEvent): void => onKey(session, event);
    const leave = (event: BeforeUnloadEvent): void => {
      if (session.state().edited) event.preventDefault();
    };
    const offered = (event: Event): void => {
      event.preventDefault();
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the event of this name
      setOffer(event as InstallOffer);
    };
    const installed = (): void => setOffer(undefined);
    addEventListener('keydown', keys);
    addEventListener('beforeunload', leave);
    addEventListener('beforeinstallprompt', offered);
    addEventListener('appinstalled', installed);
    platform().launchQueue?.setConsumer(({ files = [] }) => {
      const [first] = files;
      if (first !== undefined) session.launch(first);
    });
    return () => {
      removeEventListener('keydown', keys);
      removeEventListener('beforeunload', leave);
      removeEventListener('beforeinstallprompt', offered);
      removeEventListener('appinstalled', installed);
    };
  }, [session]);
  useEffect(() => {
    const dialog = document.querySelector<HTMLDialogElement>(`#${QUESTION}`);
    if (question === undefined || dialog === null) return undefined;
    const closed = (): void => session.answer(false);
    dialog.addEventListener('close', closed);
    if (!dialog.open) dialog.showModal();
    return () => dialog.removeEventListener('close', closed);
  }, [session, question]);

  const asked = question === undefined ? undefined : words[question.kind];
  return (
    <UiProvider locale={language} theme="system" words={WORDS}>
      <main className={s['app']}>
        <header className={s['head']}>
          <h1 className={s['name']}>{title}</h1>
          <span className={s['edited']} role="status">
            {edited ? words.edited : ''}
          </span>
          <Button quiet onClick={() => session.create()}>
            {words.create}
          </Button>
          <Button quiet onClick={() => session.open()}>
            {words.open}
          </Button>
          <Button quiet onClick={() => void session.save()}>
            {words.save}
          </Button>
          <Button quiet onClick={() => void session.saveAs()}>
            {words.saveAs}
          </Button>
          {offer === undefined ? null : (
            <Button
              tone="primary"
              onClick={() => {
                // It can be asked once
                setOffer(undefined);
                void offer.prompt();
              }}
            >
              {words.install}
            </Button>
          )}
        </header>
        {failed === undefined ? null : (
          <Notice tone="danger" alert onClose={() => session.dismiss()}>
            {words[failed]}
          </Notice>
        )}
        <DiagramEditor
          className={s['editor']}
          label={title}
          name={title.replace(/\.[a-z]+$/iu, '')}
          diagram={opened}
          onChange={(diagram) => session.edit(diagram)}
          onOpen={() => session.open()}
          onSave={() => void session.save()}
          formulas={mathjax}
        />
        {asked === undefined ? null : (
          <ConfirmDialog
            id={QUESTION}
            title={asked.title}
            description={asked.text}
            confirmLabel={asked.yes}
            cancelLabel={words.cancel}
            onConfirm={() => session.answer(true)}
          />
        )}
      </main>
    </UiProvider>
  );
}
