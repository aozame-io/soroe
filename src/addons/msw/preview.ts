/**
 * msw addon (preview): before every render (as the first loader, so story loaders already see the
 * mocks) patches `fetch` / `XMLHttpRequest` once and activates the story's `parameters.msw`.
 * Installing from the loader (not `setup`) keeps it working where only annotations are applied,
 * such as `web-catalog/bun-test`.
 */
import { definePreviewAddon } from '../../addon';
import { emit } from '../../previewApi';
import { applyNetworkMocks, installNetworkMocks } from './interceptor';
import { REQUEST_EVENT, type RequestLog } from './shared';

// The story whose handlers are active (loaders run before the render, so `currentContext()` would lag).
let storyId = '';

function report(entry: Omit<RequestLog, 'storyId' | 'time'>): void {
  const log: RequestLog = { ...entry, storyId, time: Date.now() };
  emit(REQUEST_EVENT, log);
}

export default definePreviewAddon({
  loaders: [
    (context) => {
      storyId = context.id;
      installNetworkMocks(report);
      applyNetworkMocks(context.parameters);
      return {};
    },
  ],
});
