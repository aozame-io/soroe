/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** The Elements panel: the HTML of the story, the styles of the chosen element, and what was changed. */
import { UndoIcon } from '#ui/icons';
import { Badge, Button, Empty, Muted } from '#ui/jsx';

import { t } from '../../../common/i18n';
import type { Change, ElementsAction, ElementsView } from '../shared';
import { Applied } from './applied';
import { Bar } from './bar';
import { diffOf } from './diff';
import { HtmlTree } from './htmlTree';
import { Panes } from './panes';
import { Rules } from './rules';
import {
  inSight,
  type Layout,
  type Pane,
  type TipChoice,
  titleOf,
  toggled,
  useArrangement,
} from './views';

import s from './elements.module.css';

export type PanelState = {
  view: ElementsView;
  /** What was changed here and in Controls. */
  changes: readonly Change[];
  /** The changes are shown in place of the element. */
  showsDiff: boolean;
  /** The HTML that is being written. */
  editor: { node: string; html: string } | undefined;
  /** Inspect is on, and the panel follows the pointer. */
  follows: boolean;
  /** When the description comes up at the pointer. */
  tip: TipChoice;
  /** The views that are chosen, the one that was asked for last at the end. */
  panes: readonly Pane[];
  layout: Layout;
};

type PanelActions = {
  act: (action: ElementsAction) => void;
  showDiff: (on: boolean) => void;
  copyDiff: () => void;
  undo: (change: Change) => void;
  clear: () => void;
  /** Turns Inspect on or off. On, it also lets go of the chosen element. */
  inspect: (on: boolean) => void;
  setTip: (tip: TipChoice) => void;
  setPanes: (panes: readonly Pane[]) => void;
  setLayout: (layout: Layout) => void;
  closeEditor: () => void;
};

export type PanelProps = PanelState & PanelActions;
type Props = PanelProps;

function EditBar({ changes, showsDiff, showDiff, clear }: Props) {
  if (changes.length === 0) return null;
  return (
    <div class={s['editing']} role="status">
      <strong>{t('Editing')}</strong>
      <Badge>
        {changes.length === 1 ? t('{n} change', { n: 1 }) : t('{n} changes', { n: changes.length })}
      </Badge>
      <span class={s['actions']}>
        <Button aria-pressed={showsDiff} onClick={() => showDiff(!showsDiff)}>
          {showsDiff ? t('Back to the element') : t('Show the changes')}
        </Button>
        <Button onClick={clear}>{t('Clear')}</Button>
      </span>
    </div>
  );
}

const undoName = (change: Change): string => {
  if (change.kind === 'arg') return change.name;
  return change.kind === 'style' ? change.prop : 'HTML';
};

function Changes({ changes, undo, copyDiff }: Props) {
  return (
    <div class={s['changes']}>
      <div class={s['actions']}>
        <Button onClick={copyDiff}>{t('Copy the changes')}</Button>
        <Muted>{t('Nothing is written to your files.')}</Muted>
      </div>
      {diffOf(changes).map(({ title, edits, lines }) => (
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
              <Button key={edit.id} emphasis="quiet" onClick={() => undo(edit)}>
                <UndoIcon /> {t('Undo the change of {name}', { name: undoName(edit) })}
              </Button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function Styles({ view, act, follows, inspect, pane }: Props & { pane: 'applied' | 'rules' }) {
  const { selected } = view;
  if (selected === undefined)
    return (
      <Empty
        actions={
          follows ? undefined : (
            <Button onClick={() => inspect(true)}>{t('Point at an element')}</Button>
          )
        }
      >
        {t('Point at an element in the story, or choose a line of the HTML, to see its styles.')}
      </Empty>
    );
  const { rules, name, variables, node } = selected;
  const View = pane === 'rules' ? Rules : Applied;
  return <View key={node} {...{ rules, name, variables, act }} />;
}

function Views(props: Props) {
  const {
    view,
    act,
    follows,
    inspect,
    tip,
    setTip,
    panes,
    setPanes,
    layout,
    setLayout,
    editor,
    closeEditor,
  } = props;
  const { box, isNarrow, arrangement } = useArrangement(panes.length, layout);
  const visible = inSight(panes, arrangement);
  const html = <HtmlTree view={view} act={act} whole={editor} closeWhole={closeEditor} />;
  return (
    <>
      <Bar
        selected={view.selected}
        follows={follows}
        follow={inspect}
        tip={tip}
        setTip={setTip}
        layout={layout}
        setLayout={setLayout}
        inSight={visible}
        isNarrow={isNarrow}
        toggle={(pane) => setPanes(toggled(panes, pane, visible.includes(pane)))}
        act={act}
      />
      <div ref={box} class={s['views-box']}>
        <Panes
          arrangement={arrangement}
          parts={visible.map((pane) => ({
            pane,
            title: titleOf(pane),
            content: pane === 'html' ? html : <Styles {...props} pane={pane} />,
          }))}
        />
      </div>
    </>
  );
}

export function Panel(props: Props) {
  return (
    <div class={s['panel']}>
      <EditBar {...props} />
      {props.showsDiff && props.changes.length > 0 ? <Changes {...props} /> : <Views {...props} />}
    </div>
  );
}
