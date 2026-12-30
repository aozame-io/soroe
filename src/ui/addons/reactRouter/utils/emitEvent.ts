import type { PreviewChannel } from '../../../../previewApi';
import { serializable } from '../../../../shared/channel/serialize';

/**
 * Sends an event to the React Router panel. Its data (route context, loader results...) may hold
 * functions or class instances that `postMessage` cannot clone, so it is made plain first, as
 * Storybook's channel does with telejson.
 */
export function emitEvent(channel: PreviewChannel, eventName: string, data: unknown): void {
  channel.emit(eventName, serializable(data));
}
