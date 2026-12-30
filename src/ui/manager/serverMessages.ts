/** The model of what the dev server tells the open pages over the socket (src/server/dev/serverParts.ts). */
import {
  boolean,
  fallback,
  literal,
  object,
  optional,
  picklist,
  variant,
  type InferOutput,
} from '#vendor/valibot.js';

import { listOf, tableOf } from '../../shared/model/lists';
import { FilePath, ShownDescription, StoryId, Word } from '../../shared/model/names';
import { amount } from '../../shared/model/text';
import { ReviewState, UnixTime } from '../../shared/options/reviews';
import { SharedMessage, TestConfigModel } from '../../shared/status/pageMessages';

/** Story id → value. Other values are left out. */
export const Changes = tableOf(
  StoryId,
  picklist(['status-value:new', 'status-value:modified', 'status-value:affected']),
);

const Count = amount('TestCount', { min: 0, max: 1_000_000_000, whole: true });
const off = fallback(boolean(), false);

const TestState = object({
  status: picklist(['pending', 'running', 'succeeded', 'crashed']),
  config: TestConfigModel,
  watching: off,
  cancelling: off,
  fatalError: optional(object({ message: ShownDescription, stack: optional(ShownDescription) })),
  run: object({
    triggeredBy: optional(Word),
    total: optional(Count),
    success: Count,
    error: Count,
    finishedAt: optional(UnixTime),
    coverage: optional(
      object({
        percentage: amount('Percentage', { min: 0, max: 100, whole: false }),
        status: picklist(['positive', 'warning', 'negative']),
      }),
    ),
  }),
});

/** Only from the server to the pages. */
const OwnMessage = variant('type', [
  object({ type: literal('review'), review: ReviewState }),
  object({ type: literal('changes'), changes: Changes }),
  object({ type: literal('tests'), state: TestState }),
  object({ type: literal('reload') }),
  object({ type: literal('error'), errors: listOf(ShownDescription) }),
  object({ type: literal('index'), indexChanged: off, files: listOf(FilePath) }),
]);
export type OwnMessage = InferOutput<typeof OwnMessage>;

export const ServerMessage = variant('type', [SharedMessage, OwnMessage]);
