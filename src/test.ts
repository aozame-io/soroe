/**
 * `web-catalog/test`: the same API as Storybook's `storybook/test`, built on the same libraries
 * (Testing Library, user-event, jest-dom and Vitest's expect / spy).
 *
 * `expect` matchers, `userEvent`, `fireEvent` and Testing Library's `find*` / `waitFor*` are
 * listed in the Interactions panel, as in Storybook. Write `await expect(...)` as Storybook
 * recommends; the matchers also work without `await`.
 */
import {
  findAllByAltText as domFindAllByAltText,
  findAllByDisplayValue as domFindAllByDisplayValue,
  findAllByLabelText as domFindAllByLabelText,
  findAllByPlaceholderText as domFindAllByPlaceholderText,
  findAllByRole as domFindAllByRole,
  findAllByTestId as domFindAllByTestId,
  findAllByText as domFindAllByText,
  findAllByTitle as domFindAllByTitle,
  findByAltText as domFindByAltText,
  findByDisplayValue as domFindByDisplayValue,
  findByLabelText as domFindByLabelText,
  findByPlaceholderText as domFindByPlaceholderText,
  findByRole as domFindByRole,
  findByTestId as domFindByTestId,
  findByText as domFindByText,
  findByTitle as domFindByTitle,
  fireEvent as domFireEvent,
  type FireObject,
  screen as domScreen,
  waitFor as domWaitFor,
  waitForElementToBeRemoved as domWaitForElementToBeRemoved,
  within as domWithin,
  type BoundFunctions,
  type queries,
} from '@testing-library/dom';
import { userEvent as baseUserEvent, type UserEvent } from '@testing-library/user-event';
import {
  clearAllMocks,
  fn as vitestFn,
  isMockFunction,
  resetAllMocks,
  restoreAllMocks,
  type MaybeMocked,
  type Mock,
  type Procedure,
} from '@vitest/spy';

import { callLabel, instantInteraction, interaction, registerTestApi } from './instrument';
import type { Parameters as StoryParameters } from './types';

export { expect } from './testExpect';

// ---------- Testing Library ----------

const isAsyncQuery = (name: string): boolean =>
  name.startsWith('find') || name.startsWith('waitFor');

/** Same function, listed as an async interaction. */
function instrumentAsync<A extends unknown[], R>(
  name: string,
  query: (...args: A) => Promise<R>,
): (...args: A) => Promise<R> {
  return (...args: A) => interaction(callLabel(name, args), () => query(...args));
}

/** Wraps `find*` / `waitFor*` of a query object (from `within` / `screen`). */
function instrumentQueries<Q extends object>(queries: Q): Q {
  return new Proxy(queries, {
    get(target, prop, receiver) {
      const value: unknown = Reflect.get(target, prop, receiver);
      if (typeof prop !== 'string' || typeof value !== 'function' || !isAsyncQuery(prop))
        return value;
      return (...args: unknown[]): Promise<unknown> =>
        interaction(callLabel(prop, args), async (): Promise<unknown> => {
          const result: unknown = await Reflect.apply(value, target, args);
          return result;
        });
    },
  });
}

export function within(element: HTMLElement): BoundFunctions<typeof queries> {
  return instrumentQueries(domWithin(element));
}
export const screen = instrumentQueries(domScreen);
type Promisify<F> = F extends (...args: infer A) => infer R
  ? (...args: A) => Promise<Awaited<R>>
  : F;
/** As in storybook/test: typed as async, because the debugger can pause before a call. */
type FireEvent = ((
  element: Document | Element | Node | Window,
  event: Event,
) => Promise<boolean>) & {
  [K in keyof FireObject]: Promisify<FireObject[K]>;
};

const instrumentedFireEvent = new Proxy(domFireEvent, {
  apply: (target, _this, args: Parameters<typeof domFireEvent>) =>
    instantInteraction(callLabel('fireEvent', args), () => target(...args)),
  get(target, prop, receiver) {
    const value: unknown = Reflect.get(target, prop, receiver);
    if (typeof prop !== 'string' || typeof value !== 'function') return value;
    return (...args: unknown[]): unknown =>
      instantInteraction(callLabel(`fireEvent.${prop}`, args), (): unknown =>
        Reflect.apply(value, target, args),
      );
  },
});
const looseFireEvent: unknown = instrumentedFireEvent;
// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 実行時は同期で、デバッガが止めるときだけ Promise を返す。Storybook と同じく Promise として型を付ける
export const fireEvent = looseFireEvent as FireEvent;
export const waitFor = instrumentAsync('waitFor', domWaitFor);
export const waitForElementToBeRemoved = instrumentAsync(
  'waitForElementToBeRemoved',
  domWaitForElementToBeRemoved,
);
export const findByAltText = instrumentAsync('findByAltText', domFindByAltText);
export const findAllByAltText = instrumentAsync('findAllByAltText', domFindAllByAltText);
export const findByDisplayValue = instrumentAsync('findByDisplayValue', domFindByDisplayValue);
export const findAllByDisplayValue = instrumentAsync(
  'findAllByDisplayValue',
  domFindAllByDisplayValue,
);
export const findByLabelText = instrumentAsync('findByLabelText', domFindByLabelText);
export const findAllByLabelText = instrumentAsync('findAllByLabelText', domFindAllByLabelText);
export const findByPlaceholderText = instrumentAsync(
  'findByPlaceholderText',
  domFindByPlaceholderText,
);
export const findAllByPlaceholderText = instrumentAsync(
  'findAllByPlaceholderText',
  domFindAllByPlaceholderText,
);
export const findByRole = instrumentAsync('findByRole', domFindByRole);
export const findAllByRole = instrumentAsync('findAllByRole', domFindAllByRole);
export const findByTestId = instrumentAsync('findByTestId', domFindByTestId);
export const findAllByTestId = instrumentAsync('findAllByTestId', domFindAllByTestId);
export const findByText = instrumentAsync('findByText', domFindByText);
export const findAllByText = instrumentAsync('findAllByText', domFindAllByText);
export const findByTitle = instrumentAsync('findByTitle', domFindByTitle);
export const findAllByTitle = instrumentAsync('findAllByTitle', domFindAllByTitle);

export {
  buildQueries,
  configure,
  createEvent,
  getAllByAltText,
  getAllByDisplayValue,
  getAllByLabelText,
  getAllByPlaceholderText,
  getAllByRole,
  getAllByTestId,
  getAllByText,
  getAllByTitle,
  getByAltText,
  getByDisplayValue,
  getByLabelText,
  getByPlaceholderText,
  getByRole,
  getByTestId,
  getByText,
  getByTitle,
  getConfig,
  getDefaultNormalizer,
  getElementError,
  getNodeText,
  getQueriesForElement,
  getRoles,
  getSuggestedQuery,
  isInaccessible,
  logDOM,
  logRoles,
  prettyDOM,
  prettyFormat,
  queries,
  queryAllByAltText,
  queryAllByAttribute,
  queryAllByDisplayValue,
  queryAllByLabelText,
  queryAllByPlaceholderText,
  queryAllByRole,
  queryAllByTestId,
  queryAllByText,
  queryAllByTitle,
  queryByAltText,
  queryByAttribute,
  queryByDisplayValue,
  queryByLabelText,
  queryByPlaceholderText,
  queryByRole,
  queryByTestId,
  queryByText,
  queryByTitle,
  queryHelpers,
} from '@testing-library/dom';

// ---------- userEvent ----------

/** Every method (`click`, `type`...) of a user-event object becomes an interaction. */
function instrumentUserEvent<U extends object>(target: U): U {
  return new Proxy(target, {
    get(t, prop, receiver) {
      const value: unknown = Reflect.get(t, prop, receiver);
      if (typeof prop !== 'string' || typeof value !== 'function') return value;
      if (prop === 'setup')
        return (...args: unknown[]): unknown => {
          const instance: unknown = Reflect.apply(value, t, args);
          return typeof instance === 'object' && instance !== null
            ? instrumentUserEvent(instance)
            : instance;
        };
      return (...args: unknown[]): Promise<unknown> =>
        interaction(callLabel(`userEvent.${prop}`, args), async (): Promise<unknown> => {
          const result: unknown = await Reflect.apply(value, t, args);
          return result;
        });
    },
  });
}

export const userEvent = instrumentUserEvent(baseUserEvent);
export { userEvent as uninstrumentedUserEvent, type UserEvent } from '@testing-library/user-event';

// ---------- spies ----------

/**
 * A spy, as in storybook/test. Without a type argument it is typed `(...args: unknown[]) => void`
 * (what an arg like `onClick: fn()` is), so it fits any callback prop.
 */
export function fn<T extends Procedure = (...args: unknown[]) => void>(
  implementation?: T,
): Mock<T> {
  return implementation === undefined ? vitestFn<T>() : vitestFn(implementation);
}

export {
  clearAllMocks,
  isMockFunction,
  resetAllMocks,
  restoreAllMocks,
  spyOn,
  type Mock,
  type MockInstance,
  type Mocked,
  type MockedFunction,
} from '@vitest/spy';

/** Type helper, as in `storybook/test` (`mocked(fn).mockReturnValue(...)`). */
export function mocked<T>(item: T): MaybeMocked<T> {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- storybook/test と同じく型だけの道具
  return item as MaybeMocked<T>;
}

// ---------- hooks for the preview (see src/client/preview/play.ts) ----------

/**
 * Before each render, like Storybook's `parameters.test`: `restoreMocks` (default), `clearMocks`
 * or `mockReset`.
 */
export function resetMocks(parameters: StoryParameters, args: Record<string, unknown> = {}): void {
  const test: unknown = parameters['test'];
  const opts = typeof test === 'object' && test !== null ? test : {};
  if ('mockReset' in opts && opts.mockReset === true) resetAllMocks();
  else if ('clearMocks' in opts && opts.clearMocks === true) clearAllMocks();
  else if (!('restoreMocks' in opts) || opts.restoreMocks !== false) restoreAllMocks();
  for (const [key, value] of Object.entries(args)) {
    if (isMockFunction(value) && value.getMockName() === 'vi.fn()') value.mockName(key);
  }
}

/** `canvas` and `userEvent` on the play context, as Storybook 9 provides them. */
export function playContext(canvasElement: HTMLElement): {
  canvas: BoundFunctions<typeof queries>;
  userEvent: UserEvent;
} {
  // The canvas's own document: user-event otherwise takes the one that existed when it was imported,
  // which is none when a DOM (happy-dom in bun test / Vitest) is set up after the imports.
  return {
    canvas: within(canvasElement),
    userEvent: userEvent.setup({ document: canvasElement.ownerDocument }),
  };
}

registerTestApi({ resetMocks, playContext });
