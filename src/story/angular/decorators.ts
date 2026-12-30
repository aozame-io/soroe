/* oxlint-disable typescript/no-explicit-any -- 公開の型は @storybook/angular と同じく any を既定にする（src/shared/types.ts と同じ理由） */
/** `@storybook/angular`'s decorators: each adds to what the story's render returned. */
import type { ApplicationConfig, Type } from '@angular/core';

import type { StoryContext } from '../../shared/types';
import { isComponent } from './analyze';
import { computesTemplateFromComponent } from './template';
import type { Decorator, ICollection, NgModuleMetadata } from './types';

/** Adds declarations, imports, providers and schemas to the story's module. */
export const moduleMetadata =
  <TArgs = any>(metadata: Partial<NgModuleMetadata> | null | undefined): Decorator<TArgs> =>
  (storyFn) => {
    const story = storyFn();
    const own = story.moduleMetadata ?? {};
    const added = metadata ?? {};
    return {
      ...story,
      moduleMetadata: {
        declarations: [...(added.declarations ?? []), ...(own.declarations ?? [])],
        entryComponents: [...(added.entryComponents ?? []), ...(own.entryComponents ?? [])],
        imports: [...(added.imports ?? []), ...(own.imports ?? [])],
        schemas: [...(added.schemas ?? []), ...(own.schemas ?? [])],
        providers: [...(added.providers ?? []), ...(own.providers ?? [])],
      },
    };
  };

/** Sets what `bootstrapApplication` gets: app-wide providers (`provideRouter`, `importProvidersFrom`…). */
export function applicationConfig<TArgs = any>(config: ApplicationConfig): Decorator<TArgs> {
  return (storyFn) => {
    const story = storyFn();
    const own = story.applicationConfig;
    return {
      ...story,
      applicationConfig: {
        ...config,
        ...own,
        providers: [...config.providers, ...(own?.providers ?? [])],
      },
    };
  };
}

/** Wraps the story's template: in a component (its element around the story), or by a function of the template. */
export const componentWrapperDecorator =
  <TArgs = any>(
    element: Type<unknown> | ((story: string) => string),
    props?: ICollection | ((context: StoryContext<TArgs>) => ICollection),
  ): Decorator<TArgs> =>
  (storyFn, context) => {
    const story = storyFn();
    const current = typeof props === 'function' ? props(context) : props;
    const template = isComponent(element)
      ? computesTemplateFromComponent(element, current ?? {}, story.template)
      : // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- コンポーネントでなければ、テンプレートを受け取る関数（Storybook と同じ約束）
        (element as (story: string) => string)(story.template ?? '');
    return {
      ...story,
      template,
      ...(current !== undefined || story.props !== undefined
        ? { props: { ...current, ...story.props } }
        : {}),
    };
  };
