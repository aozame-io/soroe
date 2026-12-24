/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
import { ErrorBox } from '#ui/jsx';

import { keepWhileTyping, renderControls } from '../../controls/controls';
import type { App } from '../app';
import { Dom } from '../canvas/view';
import { state } from '../state';
import { Awaited } from './awaited';
import { isAwaited } from './isAwaited';
import { SaveBar } from './saveBar';
import { canSave } from './saveStory';

import s from './saveStory.module.css';

/** The table on the page. It is plain DOM, since the docs pages of the preview show the same one. */
let table: HTMLElement | undefined;

function controls(app: App): HTMLElement {
  // Keep the focused input while typing
  if (table?.isConnected === true && keepWhileTyping(table, state)) return table;
  table = renderControls({
    options: state.parameters['controls'],
    args: state.args,
    initialArgs: state.initialArgs,
    argTypes: state.argTypes,
    globals: state.globals,
    onChange: (patch) => {
      Object.assign(state.args, patch);
      app.post({ type: 'updateArgs', args: patch });
    },
    onReset: (keys) =>
      app.post(keys === undefined ? { type: 'resetArgs' } : { type: 'resetArgs', keys }),
  });
  return table;
}

export function ControlsPanel({ app }: { app: App }) {
  if (state.error !== undefined && Object.keys(state.argTypes).length === 0)
    return <ErrorBox>{state.error.message}</ErrorBox>;
  if (isAwaited()) return <Awaited />;
  return (
    <div class={s['controls-view']}>
      <Dom node={controls(app)} />
      {canSave() ? <SaveBar key={state.selectedId} app={app} /> : null}
    </div>
  );
}
