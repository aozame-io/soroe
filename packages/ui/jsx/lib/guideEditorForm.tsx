/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ChevronDownIcon, ChevronUpIcon, TrashIcon } from '#icons';

import { Button, IconButton } from '../button';
import { Select, TextArea, TextField } from '../field';
import { useWords } from './context';
import { FormField } from './formField';
import type { GuideDraft } from './guideDrafts';
import { does } from './guideEditorHold';
import { isByPlace } from './guideSelector';

import s from './guideEditor.module.css';

/** The fields have no `value`: the panel fills them in, as it listens to them (`does`). */
export function GuideEditorForm({
  draft,
  found,
  isFirst,
  isLast,
}: {
  draft: GuideDraft;
  /** What people call the thing that the step points at. Nothing while it is not on the screen. */
  found: string | undefined;
  isFirst: boolean;
  isLast: boolean;
}) {
  const words = useWords();
  const { target } = draft;
  return (
    <div className={s['form']}>
      <FormField label={words.guideTitle}>
        {(control) => <TextField {...control} name="title" />}
      </FormField>
      <FormField label={words.guideText}>
        {(control) => <TextArea {...control} name="text" />}
      </FormField>
      <div role="group" aria-label={words.guidePlace}>
        <div className={s['label']}>{words.guidePlace}</div>
        {target === undefined ? (
          <div>{words.guideNoPlace}</div>
        ) : (
          <div className={s['place']}>
            {found === undefined ? words.guideNotHere : <strong>{found}</strong>}
            <code className={s['selector']}>{target}</code>
            {isByPlace(target) ? <p className={s['weak']}>{words.guideWeak}</p> : null}
          </div>
        )}
        <div className={s['row']}>
          <Button size="s" {...does('choose')}>
            {words.guideChoose}
          </Button>
          {target === undefined ? null : (
            <Button size="s" quiet {...does('noPlace')}>
              {words.guideRemovePlace}
            </Button>
          )}
        </div>
      </div>
      {target === undefined ? null : (
        <div className={s['two']}>
          <FormField label={words.guideGoesOn}>
            {(control) => (
              <Select {...control} name="action">
                <option value="">{words.guideOnNext}</option>
                <option value="press">{words.guideOnPress}</option>
                <option value="fill">{words.guideOnFill}</option>
              </Select>
            )}
          </FormField>
          <FormField label={words.guideSide}>
            {(control) => (
              <Select {...control} name="side">
                <option value="">{words.guideSideAuto}</option>
                <option value="above">{words.guideAbove}</option>
                <option value="below">{words.guideBelow}</option>
                <option value="start">{words.guideBefore}</option>
                <option value="end">{words.guideAfter}</option>
              </Select>
            )}
          </FormField>
        </div>
      )}
      <div className={s['row']}>
        {/* Not `disabled`: that would take the focus away after the last move */}
        <IconButton
          icon={<ChevronUpIcon />}
          label={words.moveUp}
          aria-disabled={isFirst ? 'true' : undefined}
          {...does('up')}
        />
        <IconButton
          icon={<ChevronDownIcon />}
          label={words.moveDown}
          aria-disabled={isLast ? 'true' : undefined}
          {...does('down')}
        />
        <IconButton icon={<TrashIcon />} label={words.guideRemove} {...does('remove')} />
      </div>
    </div>
  );
}
