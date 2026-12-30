/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** The Code tab: the code of the story, to read, to copy and, where the preview can draw it, to change. */
import { CopyIcon, ResetIcon } from '#ui/icons';
import { Button, Empty, Muted } from '#ui/jsx';

import type { StorySource } from '../../../shared/channel/channel';
import { codeField, type CodeField } from '../../common/codeField';
import { highlightInto } from '../../common/highlight';
import { t } from '../../common/i18n';
import type { App } from '../app';
import { Dom } from '../canvas/view';
import { Icon } from '../icon';
import { state } from '../state';
import { copy } from '../ui';
import { Awaited } from './awaited';
import { editCode, editOf } from './codeEdits';
import { isAwaited } from './isAwaited';

import s from './panels.module.css';

function LineNumbers({ code }: { code: string }) {
  const count = [...code.matchAll(/\n/gu)].length + 1;
  return (
    <span class={s['code-lines']} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => `${String(i + 1)}\n`).join('')}
    </span>
  );
}

function ReadOnly({ code, language }: StorySource) {
  return (
    <pre>
      <LineNumbers code={code} />
      {/* The docs pages, which have no Preact, color their code with the same function */}
      <code
        class={`language-${language}`}
        ref={(el) => {
          if (el !== null && el.textContent !== code) highlightInto(el, code);
        }}
      />
    </pre>
  );
}

/** The field on the page. It is plain DOM, and keeps its undo history while the panel is drawn again. */
let kept: { id: string; own: string; field: CodeField } | undefined;

function fieldFor(app: App, id: string, own: string, code: string): CodeField {
  if (kept?.id === id && kept.own === own && kept.field.area.value === code) return kept.field;
  const field = codeField({
    id: 'soroe-code-edit',
    name: t('Code of the story'),
    value: code,
    language: 'tsx',
    lineNumbers: true,
    onInput: (value) => {
      editCode(app, id, value, own);
    },
  });
  kept = { id, own, field };
  return field;
}

const NOT_DEFINED = /is not defined|Can't find variable/u;

/** Why the code is not on screen: it cannot be read, or it failed while it was drawn. */
function problem(id: string): string | undefined {
  const edit = editOf(id);
  if (edit === undefined) return undefined;
  const message = edit.error ?? state.error?.message;
  if (message === undefined || !NOT_DEFINED.test(message)) return message;
  return `${message}. ${t('Only the names that the story file uses can be used here.')}`;
}

export function CodePanel({ app }: { app: App }) {
  const { source, selectedId: id } = state;
  if (isAwaited()) return <Awaited />;
  if (source === undefined || source.code === '' || id === undefined)
    return <Empty>{t('No source available.')}</Empty>;
  const edit = editOf(id);
  const code = edit?.code ?? source.code;
  const field = source.editable === true ? fieldFor(app, id, source.code, code) : undefined;
  field?.setError(problem(id));
  return (
    <div class={s['code']}>
      <div class={s['code-head']}>
        <span class={s['code-lang']}>{source.language}</span>
        {edit === undefined ? null : (
          <Muted>
            {t('Edited. Only this page shows it, until you reload.')}{' '}
            {/^\s*export\s/mu.test(code) ? null : t('Controls do not change it.')}
          </Muted>
        )}
        <span class={s['code-tools']}>
          {edit === undefined ? null : (
            <Button onClick={() => field?.setValue(source.code)}>
              <Icon name={ResetIcon} />
              {t('Undo all edits')}
            </Button>
          )}
          <Button onClick={() => void copy(code, t('Copied'))}>
            <Icon name={CopyIcon} />
            {t('Copy')}
          </Button>
        </span>
      </div>
      {field === undefined ? (
        <ReadOnly {...source} />
      ) : (
        <div class={s['code-edit']}>
          <Dom node={field.element} />
        </div>
      )}
    </div>
  );
}
