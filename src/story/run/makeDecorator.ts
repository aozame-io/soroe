/** Storybook's `makeDecorator` (`storybook/preview-api`), ported so decorators written with it work as they are. */
import type { StoryContext } from '../../shared/types';

type GetStory = (update?: { args?: Record<string, unknown> }) => unknown;
type DecoratorFn = (getStory: GetStory, context: StoryContext) => unknown;

export type MakeDecoratorOptions = {
  name: string;
  parameterName: string;
  skipIfNoParametersOrOptions?: boolean;
  wrapper: (
    getStory: GetStory,
    context: StoryContext,
    settings: { options: unknown; parameters: unknown },
  ) => unknown;
};

/** As a decorator, or called with options for one. */
export type MadeDecorator = {
  (getStory: GetStory, context: StoryContext): unknown;
  (...options: unknown[]): DecoratorFn;
};

function isDisabled(parameters: unknown): boolean {
  return typeof parameters === 'object' && parameters !== null && 'disable' in parameters
    ? Boolean(parameters.disable)
    : false;
}

const isGetStory = (v: unknown): v is GetStory => typeof v === 'function';
const isContext = (v: unknown): v is StoryContext =>
  typeof v === 'object' && v !== null && 'parameters' in v;

/**
 * `withX` used as a decorator reads `parameters[parameterName]`; `withX(options)` returns one with
 * those options. `parameters[parameterName].disable` skips the wrapper.
 */
export function makeDecorator({
  name,
  parameterName,
  wrapper,
  skipIfNoParametersOrOptions = false,
}: MakeDecoratorOptions): MadeDecorator {
  const decorator =
    (options?: unknown): DecoratorFn =>
    (getStory, context) => {
      const parameters: unknown = context.parameters[parameterName];
      if (isDisabled(parameters)) return getStory();
      if (skipIfNoParametersOrOptions && options === undefined && parameters === undefined)
        return getStory();
      return wrapper(getStory, context, { options, parameters });
    };
  function made(getStory: GetStory, context: StoryContext): unknown;
  function made(...options: unknown[]): DecoratorFn;
  function made(...args: unknown[]): unknown {
    const [first, second] = args;
    if (isGetStory(first) && isContext(second)) return decorator()(first, second);
    const withOptions = decorator(args.length > 1 ? args : first);
    return (...inner: unknown[]): unknown => {
      const [getStory, context] = inner;
      if (isGetStory(getStory) && isContext(context)) return withOptions(getStory, context);
      throw new Error(
        `Passing stories directly into ${name}() is not allowed, instead use addDecorator(${name}) and pass options with the '${parameterName}' parameter`,
      );
    };
  }
  return made;
}
