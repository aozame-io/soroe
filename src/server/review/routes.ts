/**
 * The dev server's review endpoints: the manager reads the review and takes or dismisses it, and
 * `soroe tools review create` publishes one. Every change is pushed to the open managers.
 */
import { unknown } from '#vendor/valibot.js';

import { readBody } from '../../shared/model/read';
import { readReview, type ReviewState } from '../../shared/options/reviews';
import {
  isOwnJsonRequest,
  isOwnOrigin,
  LOCAL_ONLY,
  type HostRules,
} from '../../shared/request/hosts';
import type { StoryIndex } from '../../shared/types';
import { createReviewStore, unknownStoryIds } from './store';

export const REVIEW_ENDPOINT = '/__soroe/review';

export type ReviewMessage = { type: 'review'; review: ReviewState };

const json = (body: unknown, status = 200): Response =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

export function reviewRoutes(
  index: () => Promise<StoryIndex>,
  broadcast: (msg: ReviewMessage) => void,
  hosts?: () => HostRules,
) {
  const store = createReviewStore();
  const changed = (): Response => {
    const review = store.state();
    broadcast({ type: 'review', review });
    return json(review);
  };
  return {
    state: store.state,
    async respond(req: Request, pathname: string): Promise<Response | undefined> {
      if (pathname === REVIEW_ENDPOINT) {
        if (req.method === 'GET') return json(store.state());
        if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
        // a review is shown to the user as the agent's: no website may write one
        if (!isOwnJsonRequest(req, hosts?.())) return new Response('Forbidden', { status: 403 });
        const sent = readReview(await readBody(unknown(), req));
        if (sent.kind === 'problems') return json({ problems: sent.problems }, 400);
        const unknownIds = unknownStoryIds(sent.review, await index());
        if (unknownIds.length > 0) return json({ unknownIds }, 422);
        store.publish(sent.review);
        return changed();
      }
      if (req.method !== 'POST') return undefined;
      const action = pathname.startsWith(`${REVIEW_ENDPOINT}/`);
      if (action && !isOwnOrigin(req, hosts?.() ?? LOCAL_ONLY))
        return new Response('Forbidden', { status: 403 });
      if (pathname === `${REVIEW_ENDPOINT}/accept`) {
        store.accept();
        return changed();
      }
      if (pathname === `${REVIEW_ENDPOINT}/dismiss`) {
        store.dismiss();
        return changed();
      }
      return undefined;
    },
    /** Project files changed now. */
    filesChanged(): void {
      if (store.markStale(Date.now())) broadcast({ type: 'review', review: store.state() });
    },
  };
}
