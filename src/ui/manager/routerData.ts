import type { RenderData } from './apiTypes';
import type { ManagerContext } from './registry';

/** The story on screen, as Storybook's router names it. */
export function routerData(ctx: Pick<ManagerContext, 'storyId' | 'viewMode'>): RenderData {
  return {
    storyId: ctx.storyId,
    viewMode: ctx.viewMode,
    path: `/${ctx.viewMode}/${ctx.storyId ?? ''}`,
  };
}
