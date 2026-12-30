/** What the manager does when an addon emits one of Storybook's core events. */
import {
  FORCE_RE_RENDER,
  FORCE_REMOUNT,
  RESET_STORY_ARGS,
  SELECT_STORY,
  UPDATE_GLOBALS,
  UPDATE_STORY_ARGS,
} from '../../coreEvents';
import { isRecord, stringArray, stringOr } from '../../shared/guards';
import type { API } from './apiTypes';
import type { App } from './app';
import { remount } from './toolbar/autoplay';

/** What the events may do to the app. */
export type Ops = Pick<App, 'select' | 'setGlobals' | 'post' | 'renderPanel' | 'renderToolbar'>;

/** Core events an addon can emit to drive the UI, as in Storybook. Returns true when handled. */
export function handleCoreEvent(api: API, ops: Ops, event: string, payload: unknown): boolean {
  const p = isRecord(payload) ? payload : {};
  switch (event) {
    case UPDATE_GLOBALS: {
      if (isRecord(p['globals'])) api.updateGlobals(p['globals']);
      return true;
    }
    case UPDATE_STORY_ARGS: {
      if (isRecord(p['updatedArgs'])) api.updateStoryArgs(undefined, p['updatedArgs']);
      return true;
    }
    case RESET_STORY_ARGS: {
      api.resetStoryArgs(undefined, stringArray(p['argNames']));
      return true;
    }
    case FORCE_RE_RENDER:
    case FORCE_REMOUNT: {
      remount(ops);
      return true;
    }
    case SELECT_STORY: {
      api.selectStory(stringOr(p['storyId']) ?? stringOr(p['kind']), stringOr(p['story']));
      return true;
    }
    default: {
      return false;
    }
  }
}
