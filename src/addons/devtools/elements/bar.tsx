/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** The buttons of the Elements panel: inspecting, the box at the pointer, and what the panel shows. */
import type { ComponentChildren } from '#preact';
import {
  CodeIcon,
  ColumnsIcon,
  InspectIcon,
  ListIcon,
  MessageIcon,
  PencilIcon,
  TableIcon,
} from '#ui/icons';
import { IconButton, Muted, ToggleButton, ToolSelect } from '#ui/jsx';

import { t } from '../../../client/i18n';
import type { ElementsAction, ElementsView } from '../shared';
import { type Layout, LAYOUTS, type Pane, type TipChoice, TIPS, titleOf } from './views';

import s from './elements.module.css';

const tipTitle = (tip: TipChoice): string => {
  if (tip === 'off') return t('Hidden');
  return tip === '0' ? t('At once') : t('After {n} s', { n: Number(tip) / 1000 });
};

const hintOf = (pane: Pane): string => {
  if (pane === 'html') return t('HTML of the story');
  return pane === 'applied'
    ? t('What counts for the element, as a table')
    : t('Every rule that matches, also what is overridden');
};

const layoutTitle = (layout: Layout): string => {
  if (layout === 'auto') return t('By the room there is');
  return layout === 'columns' ? t('In columns') : t('Above each other');
};

export type BarProps = {
  selected: ElementsView['selected'];
  /** Inspect is on, and the panel follows the pointer. */
  follows: boolean;
  /** Turns that on or off, or lets go of the chosen element. */
  follow: (on: boolean) => void;
  tip: TipChoice;
  setTip: (tip: TipChoice) => void;
  inSight: readonly Pane[];
  isNarrow: boolean;
  layout: Layout;
  setLayout: (layout: Layout) => void;
  toggle: (pane: Pane) => void;
  act: (action: ElementsAction) => void;
};

function Views({ inSight, isNarrow, toggle }: Pick<BarProps, 'inSight' | 'isNarrow' | 'toggle'>) {
  const button = (pane: Pane, icon: ComponentChildren) => (
    <ToggleButton
      emphasis="quiet"
      pressed={inSight.includes(pane)}
      onChange={() => toggle(pane)}
      title={hintOf(pane)}
    >
      {isNarrow ? null : icon} {titleOf(pane)}
    </ToggleButton>
  );
  return (
    <span class={s['views']} role="group" aria-label={t('What the panel shows')}>
      {button('html', <CodeIcon />)}
      {button('applied', <TableIcon />)}
      {button('rules', <ListIcon />)}
    </span>
  );
}

function Tip({ tip, setTip, isNarrow }: Pick<BarProps, 'tip' | 'setTip' | 'isNarrow'>) {
  return (
    <ToolSelect
      label={t('Description at the pointer')}
      labelled={!isNarrow}
      iconOnly={isNarrow}
      prefix={isNarrow ? <MessageIcon /> : undefined}
      items={TIPS.map((value) => ({ value, title: tipTitle(value) }))}
      value={tip}
      onChange={(value) => {
        const next = TIPS.find((one) => one === value);
        if (next !== undefined) setTip(next);
      }}
    />
  );
}

function LayoutSelect({ layout, setLayout }: Pick<BarProps, 'layout' | 'setLayout'>) {
  return (
    <ToolSelect
      label={t('Layout of the panel')}
      iconOnly
      prefix={<ColumnsIcon />}
      items={LAYOUTS.map((value) => ({ value, title: layoutTitle(value) }))}
      value={layout}
      onChange={(value) => {
        const next = LAYOUTS.find((one) => one === value);
        if (next !== undefined) setLayout(next);
      }}
    />
  );
}

function Chosen({
  selected,
  follows,
  isNarrow,
  act,
}: Pick<BarProps, 'selected' | 'follows' | 'isNarrow' | 'act'>) {
  if (selected === undefined) return null;
  return (
    <span class={s['chosen']}>
      <code title={selected.name}>{selected.name}</code> <Muted>{selected.size}</Muted>
      {follows && !isNarrow ? <Muted>{t('Click to keep this element')}</Muted> : null}
      {follows ? null : (
        <IconButton
          icon={<PencilIcon />}
          label={t('Edit the HTML of {name}', { name: selected.name })}
          onClick={() => act({ type: 'readHtml', node: selected.node })}
        />
      )}
    </span>
  );
}

export function Bar(props: BarProps) {
  const { follows, follow, isNarrow } = props;
  const inspect = (
    <ToggleButton
      emphasis="quiet"
      pressed={follows}
      onChange={follow}
      aria-label={t('Inspect')}
      title={isNarrow ? t('Inspect') : undefined}
    >
      <InspectIcon /> {isNarrow ? null : t('Inspect')}
    </ToggleButton>
  );
  if (isNarrow)
    return (
      <>
        <div class={s['bar']}>
          {inspect}
          <Views {...props} />
        </div>
        <div class={s['bar']}>
          <Tip {...props} />
          <LayoutSelect {...props} />
          <Chosen {...props} />
        </div>
      </>
    );
  return (
    <div class={s['bar']}>
      {inspect}
      <Tip {...props} />
      <Chosen {...props} />
      <Views {...props} />
      <LayoutSelect {...props} />
    </div>
  );
}
