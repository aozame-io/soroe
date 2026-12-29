/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** The Elements panel: the HTML of the story, the styles of the chosen element, and what was changed. */
import { PencilIcon, UndoIcon } from '#ui/icons';
import { Badge, Button, Empty, IconButton, Muted } from '#ui/jsx';

import { t } from '../../../client/i18n';
import type { Edit, ElementsAction, ElementsView } from '../shared';
import { diffOf } from './diff';
import { HtmlEditor, HtmlTree } from './htmlTree';
import { Rules } from './rules';

import s from './elements.module.css';

export type PanelState = {
  view: ElementsView;
  /** The changes are shown in place of the element. */
  showsDiff: boolean;
  /** The HTML that is being written. */
  editor: { node: string; html: string } | undefined;
  /** Inspect is on, and the panel follows the pointer. */
  follows: boolean;
};

type PanelActions = {
  act: (action: ElementsAction) => void;
  showDiff: (on: boolean) => void;
  copyDiff: () => void;
  /** Turns Inspect on, or lets go of the chosen element. */
  pick: () => void;
  closeEditor: () => void;
};

export type PanelProps = PanelState & PanelActions;
type Props = PanelProps;

function EditBar({ view, showsDiff, showDiff, act }: Props) {
  const { edits } = view;
  if (edits.length === 0) return null;
  return (
    <div class={s['editing']} role="status">
      <strong>{t('Editing')}</strong>
      <Badge>
        {edits.length === 1 ? t('{n} change', { n: 1 }) : t('{n} changes', { n: edits.length })}
      </Badge>
      <span class={s['actions']}>
        <Button aria-pressed={showsDiff} onClick={() => showDiff(!showsDiff)}>
          {showsDiff ? t('Back to the element') : t('Show the changes')}
        </Button>
        <Button onClick={() => act({ type: 'clear' })}>{t('Clear')}</Button>
      </span>
    </div>
  );
}

const undoName = (edit: Edit): string => (edit.kind === 'style' ? edit.prop : 'HTML');

function Changes({ view, act, copyDiff }: Props) {
  return (
    <div class={s['changes']}>
      <div class={s['actions']}>
        <Button onClick={copyDiff}>{t('Copy the changes')}</Button>
        <Muted>{t('Nothing is written to your files.')}</Muted>
      </div>
      {diffOf(view.edits).map(({ title, edits, lines }) => (
        <section key={edits[0]?.id}>
          <h3>{title}</h3>
          <pre>
            {lines.map(({ sign, text }, i) => (
              // oxlint-disable-next-line react/no-array-index-key -- lines can be alike, and they are drawn from scratch
              <div key={i} data-sign={sign === ' ' ? undefined : sign}>
                {sign} {text}
              </div>
            ))}
          </pre>
          <div class={s['actions']}>
            {edits.map((edit) => (
              <Button
                key={edit.id}
                emphasis="quiet"
                onClick={() => act({ type: 'undo', edit: edit.id })}
              >
                <UndoIcon /> {t('Undo the change of {name}', { name: undoName(edit) })}
              </Button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function Chosen(props: Props) {
  const { view, act, editor, closeEditor, pick, follows } = props;
  const { selected } = view;
  if (selected === undefined)
    return (
      <Empty
        actions={follows ? undefined : <Button onClick={pick}>{t('Point at an element')}</Button>}
      >
        {t('Point at an element in the story, or choose a line of the HTML, to see its styles.')}
      </Empty>
    );
  return (
    <>
      <div class={s['chosen']}>
        <code>{selected.name}</code> <Muted>{selected.size}</Muted>
        <span class={s['actions']}>
          <IconButton
            icon={<PencilIcon />}
            label={t('Edit the HTML of {name}', { name: selected.name })}
            onClick={() => act({ type: 'readHtml', node: selected.node })}
          />
          {follows ? (
            <Muted>{t('Click to keep this element')}</Muted>
          ) : (
            <Button onClick={pick}>{t('Point at another element')}</Button>
          )}
        </span>
      </div>
      {editor === undefined ? (
        <Rules
          key={selected.node}
          rules={selected.rules}
          name={selected.name}
          variables={selected.variables}
          act={act}
        />
      ) : (
        <HtmlEditor
          key={editor.node}
          html={editor.html}
          cancel={closeEditor}
          save={(html) => {
            closeEditor();
            act({ type: 'writeHtml', node: editor.node, html });
          }}
        />
      )}
    </>
  );
}

export function Panel(props: Props) {
  return (
    <div class={s['panel']}>
      <EditBar {...props} />
      {props.showsDiff && props.view.edits.length > 0 ? (
        <Changes {...props} />
      ) : (
        <>
          <HtmlTree
            view={props.view}
            act={props.act}
            edit={(node) => {
              props.act({ type: 'select', node });
              props.act({ type: 'readHtml', node });
            }}
          />
          <div class={s['styles']}>
            <Chosen {...props} />
          </div>
        </>
      )}
    </div>
  );
}
