/** The addon's UI half: the Baseline panel. It asks the canvas for a check while it is the open panel. */
import { STORY_RENDERED } from '@soroe/soroe/core-events';
import { HIGHLIGHT, REMOVE_HIGHLIGHT } from '@soroe/soroe/highlight';
import { addons, type API, types, useParameter, useStorybookState } from '@soroe/soroe/manager';

import { note, reportView } from './panel';
import {
  ADDON_ID,
  CHECK_EVENT,
  type FeatureResult,
  PANEL_ID,
  PARAM_KEY,
  type Report,
  RESULT_EVENT,
  settingsOf,
} from './shared';
import { t } from './texts';

const HIGHLIGHT_ID = `${ADDON_ID}/feature`;

addons.register(ADDON_ID, (api: API) => {
  /** The latest answer: a report, or why there is none. */
  let result: { storyId: string; report: Report | string } | undefined;
  let asked: string | undefined;
  let shown: string | undefined;

  const hide = (): void => {
    if (shown !== undefined) api.emit(REMOVE_HIGHLIGHT, HIGHLIGHT_ID);
    shown = undefined;
  };
  const ask = (storyId: string): void => {
    if (asked === storyId) return;
    asked = storyId;
    api.emit(CHECK_EVENT, storyId);
  };
  const forget = (): void => {
    hide();
    result = undefined;
    asked = undefined;
    api.refresh();
  };
  const toggle = ({ id, uses }: FeatureResult): void => {
    const again = shown === id;
    hide();
    if (!again) {
      shown = id;
      const selectors = [...new Set(uses.flatMap((u) => u.selector ?? []))];
      api.emit(HIGHLIGHT, { id: HIGHLIGHT_ID, selectors });
    }
    api.refresh();
  };

  // Drawn again: other args, other globals, a saved file
  api.on(STORY_RENDERED, forget);
  api.on(RESULT_EVENT, (storyId: string, report: Report | string) => {
    asked = undefined;
    result = { storyId, report };
    api.refresh();
  });

  function Panel(active: boolean): HTMLElement {
    const { storyId = '' } = useStorybookState();
    const parameters = { [PARAM_KEY]: useParameter<unknown>(PARAM_KEY, undefined) };
    if (settingsOf(parameters).test === 'off')
      return note(t('The Baseline check is off for this story.'));
    if (result?.storyId !== storyId) {
      if (active) ask(storyId);
      return note(t('Checking the story…'));
    }
    const { report } = result;
    if (typeof report === 'string')
      return note(t('Could not check the story: {error}', { error: report }));
    return reportView(report, { rerun: forget, toggle, shown });
  }

  addons.add(PANEL_ID, {
    type: types.PANEL,
    title: () => t('Baseline'),
    paramKey: PARAM_KEY,
    render: ({ active }) => Panel(active === true),
  });
});
