/**
 * What the catalog's pages and the dev server send each other over the socket: the channel events of
 * addons and the statuses go both ways, and a page also sends the commands of the test widget.
 */
import {
  array,
  boolean,
  fallback,
  literal,
  object,
  optional,
  tuple,
  unknown,
  variant,
} from '#vendor/valibot.js';

import { listOf } from '../model/lists';
import { StoryId } from '../model/names';
import { text } from '../model/text';
import { StatusModel, TypeId } from './statusModel';

/** Anything that is not a status is dropped from a patch, and the rest of it counts. */
export const StatusPatchModel = fallback(
  object({
    set: fallback(listOf(StatusModel), []),
    unset: fallback(listOf(tuple([StoryId, TypeId])), []),
  }),
  { set: [], unset: [] },
);

/** The args are the addon's own: its two halves agree on them, so they are not looked into. */
const EventMessage = object({
  type: literal('event'),
  event: text('ChannelEvent', { min: 1, max: 1000 }),
  args: fallback(array(unknown()), []),
});
const StatusesMessage = object({ type: literal('statuses'), patch: StatusPatchModel });

const off = fallback(boolean(), false);
export const TestConfigModel = fallback(object({ coverage: off, a11y: off }), {
  coverage: false,
  a11y: false,
});

const tests = { type: literal('tests') };
const TestsMessage = variant('action', [
  object({
    ...tests,
    action: literal('run'),
    /** Storybook's names, and `external:<who>` (`TestWidgetState`). */
    triggeredBy: text('TestTrigger', { min: 1, max: 200 }),
    storyIds: optional(array(StoryId)),
  }),
  object({ ...tests, action: literal('cancel') }),
  object({ ...tests, action: literal('watch'), to: off }),
  object({ ...tests, action: literal('config'), config: TestConfigModel }),
  object({ ...tests, action: literal('clear') }),
]);

/** Goes both ways. */
export const SharedMessage = variant('type', [EventMessage, StatusesMessage]);
/** From a page to the dev server. */
export const PageMessage = variant('type', [EventMessage, StatusesMessage, TestsMessage]);
