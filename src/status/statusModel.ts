/**
 * The model of a status that comes from another side. Beside ./statusStore.ts and not in it: the types of
 * that file are read by addons, where Valibot's are not installed.
 */
import { boolean, fallback, object, optional, picklist, unknown } from '#vendor/valibot.js';

import { tableOf } from '../model/lists';
import { ShownDescription, ShownTitle, StoryId } from '../model/names';
import { read } from '../model/read';
import { text } from '../model/text';
import { STATUS_VALUES, type StatusesByStoryIdAndTypeId } from './statusStore';

/** `storybook/component-test`: the addon or tool that sets a status. */
export const TypeId = text('StatusTypeId', { min: 1, max: 500 });

/** A status from the other side. The text is shown as it came, or cut when it is far too long. */
export const StatusModel = object({
  value: picklist(STATUS_VALUES),
  typeId: TypeId,
  storyId: StoryId,
  title: ShownTitle,
  description: ShownDescription,
  data: optional(unknown()),
  sidebarContextMenu: fallback(optional(boolean()), undefined),
});

const StatusesModel = tableOf(StoryId, tableOf(TypeId, StatusModel));

/** Statuses arriving from the other side: anything that is not a status is dropped. */
export const toStatuses = (value: unknown): StatusesByStoryIdAndTypeId =>
  read(StatusesModel, value) ?? {};
