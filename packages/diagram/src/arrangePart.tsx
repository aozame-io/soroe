/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ToolButton } from '#soroe-ui';

import { AlignIcon, type AlignIconName } from './alignIcon';
import type { Commands } from './editor/commands';
import type { DiagramWords } from './words';

import s from './panel.module.css';

const ALIGNS = [
  ['left', 'center', 'right'],
  ['top', 'middle', 'bottom'],
] as const;

/** Lines several chosen shapes up. With one there is nothing to line up with. */
export function ArrangePart({ commands, words }: { commands: Commands; words: DiagramWords }) {
  const count = commands.inRow();
  if (count < 2) return null;
  const button = (name: AlignIconName, onClick: () => void, disabled = false) => (
    <ToolButton
      key={name}
      icon={<AlignIcon name={name} />}
      label={words.lineUps[name]}
      disabled={disabled}
      onClick={onClick}
    />
  );
  return (
    <section className={s['part']} aria-label={words.lineUp}>
      <h3 className={s['title']}>{words.lineUp}</h3>
      {ALIGNS.map((row) => (
        <div key={row[0]} className={s['tools']}>
          {row.map((to) => button(to, () => commands.align(to)))}
        </div>
      ))}
      <div className={s['tools']}>
        {button('spread-x', () => commands.spread('x'), count < 3)}
        {button('spread-y', () => commands.spread('y'), count < 3)}
        {button('size-x', () => commands.sameSize('x'))}
        {button('size-y', () => commands.sameSize('y'))}
      </div>
    </section>
  );
}
