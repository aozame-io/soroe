/**
 * msw addon (preview): patches `fetch` / `XMLHttpRequest` once, and before every render (as the
 * first loader, so story loaders already see the mocks) activates the story's `parameters.msw`.
 */
import { definePreviewAddon } from '../../addon';
import { applyNetworkMocks, installNetworkMocks } from './interceptor';
import { REQUEST_EVENT, type RequestLog } from './shared';

// The story whose handlers are active (loaders run before the render, so `currentContext()` would lag).
let storyId: string | undefined;

export default definePreviewAddon({
  loaders: [
    (context) => {
      storyId = context.id;
      applyNetworkMocks(context.parameters);
      return {};
    },
  ],
  setup(api) {
    installNetworkMocks((entry) => {
      if (storyId === undefined) return;
      const log: RequestLog = { ...entry, storyId, time: Date.now() };
      api.emit(REQUEST_EVENT, log);
    });
  },
});
