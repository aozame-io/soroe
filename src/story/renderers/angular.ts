/**
 * Angular renderer, with the API of `@storybook/angular`. A story's `render` returns
 * `{ props, template?, moduleMetadata?, applicationConfig?, styles? }`; without a template the
 * meta's `component` is rendered with the args that are its inputs and outputs bound. The
 * decorators `moduleMetadata`, `applicationConfig` and `componentWrapperDecorator` and
 * `argsToTemplate` are exported from here (`@soroe/soroe/angular`).
 *
 * Components are compiled in the browser by Angular's JIT compiler. The project's sources need the
 * `@soroe/soroe/plugins/angular` bundler plugin (signal inputs, `templateUrl`, `styleUrl`).
 *
 * Each story is an application of its own (`bootstrapApplication`). New args reach the running
 * application, so the component keeps its state; a new template or new module metadata starts it anew.
 */
import type { Args, RenderResult, RendererModule } from '../../shared/types';
import { argTypesFor } from '../angular/compodoc';
import { mount, unmount as unmountStory, withTemplate } from '../angular/mount';
import { computesTemplateSourceFromComponent } from '../angular/template';

export { argsToTemplate, type ArgsToTemplateOptions } from '../angular/template';
export { setCompodocJson } from '../angular/compodoc';
export {
  applicationConfig,
  componentWrapperDecorator,
  moduleMetadata,
} from '../angular/decorators';
export { definePreview } from '../run/csfFactories';
export type * from '../angular/types';

export const render: RendererModule['render'] = async (storyFn, el, context) => {
  await mount(el, storyFn(), context.component, context.id);
};

export const unmount: RendererModule['unmount'] = unmountStory;

/** A class loaded again is a new class to Angular's compiler: the page starts over. */
export const reloadOnUpdate = true;

export function defaultRender(_component: unknown, args: Args): RenderResult {
  return { props: args };
}

export const rendered: NonNullable<RendererModule['rendered']> = (result, context) =>
  withTemplate(result, context.component);

export function sourceSnippet(component: unknown, args: Args): string | undefined {
  return component === undefined ? undefined : computesTemplateSourceFromComponent(component, args);
}

export const extractArgTypes: RendererModule['extractArgTypes'] = argTypesFor;
