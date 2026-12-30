/**
 * `$app/forms` (and `@soroe/soroe/sveltekit/forms.mock`), as Storybook's SvelteKit framework mocks it
 * (src/mocks/app/forms.ts): `use:enhance` runs SvelteKit's submit flow, with `formAction` in place
 * of the request to the server. Set the result in `beforeEach`:
 * `formAction.mockResolvedValue({ type: 'failure', status: 400, data: { error: 'Invalid email' } })`.
 */
import { fn } from '../../../../story/testing/spy';
import { action } from '../../shared';
import { noteConfiguration } from './docsIsolation';
import { goto, refreshAll } from './navigation';
import { page } from './state.svelte';

/** The result of a form action, which `formAction` resolves to. */
export type ActionResult =
  | { type: 'success'; status: number; data?: Record<string, unknown>; location?: string }
  | { type: 'failure'; status: number; data?: Record<string, unknown>; location?: string }
  | { type: 'redirect'; status: number; location: string }
  | { type: 'error'; status?: number; error: unknown; location?: string };

/** What `formAction` receives: the submission SvelteKit would send to the server. */
export type FormSubmission = {
  action: URL;
  formData: FormData;
  formElement: HTMLFormElement;
  submitter: HTMLElement | null;
};

type UpdateOptions = { reset?: boolean; refreshAll?: boolean; invalidateAll?: boolean };

type SubmitCallback = (opts: {
  formData: FormData;
  formElement: HTMLFormElement;
  action: URL;
  result: ActionResult;
  update: (options?: UpdateOptions) => Promise<void>;
}) => unknown;

export type SubmitFunction = (
  input: FormSubmission & { controller: AbortController; cancel: () => void },
) => SubmitCallback | undefined | Promise<SubmitCallback | undefined>;

const name = (n: string): string => `$app/forms::${n}`;

/** Stands in for the server's form action. Resolves `{ type: 'success', status: 200 }` by default. */
export const formAction = action(
  name('formAction'),
  (_submission: FormSubmission): Promise<ActionResult> =>
    Promise.resolve({ type: 'success', status: 200 }),
);

/** Applies a result to the page, like SvelteKit: a redirect calls `goto`, an error sets `page.error`. */
export const applyAction = action(name('applyAction'), async (result: ActionResult) => {
  if (result.type === 'redirect') {
    await goto(result.location);
    return;
  }
  if (result.type === 'error') {
    page.error = errorOf(result.error);
    page.status = result.status ?? 500;
    return;
  }
  page.form = result.data;
  page.status = result.status;
});

function errorOf(error: unknown): { message: string } {
  if (error instanceof Error) return { message: error.message };
  if (typeof error === 'object' && error !== null && 'message' in error)
    return { message: String(error.message) };
  return { message: String(error) };
}

/** Stories have no server response to deserialize: give it an implementation if a component needs one. */
export const deserialize = action<[result: string], ActionResult | undefined>(name('deserialize'));

/** Read after an await (the submission may have been aborted meanwhile). */
const isAborted = (signal: AbortSignal): boolean => signal.aborted;

type Submitter = HTMLButtonElement | HTMLInputElement;

function submitterOf(event: Event): Submitter | null {
  const submitter = 'submitter' in event ? event.submitter : null;
  return submitter instanceof HTMLButtonElement || submitter instanceof HTMLInputElement
    ? submitter
    : null;
}

/** `form.action` / `form.method` without inputs named `action` / `method` shadowing them. */
function formAttribute(form: HTMLFormElement, key: 'action' | 'method'): string {
  const value: unknown = Reflect.get(HTMLFormElement.prototype.cloneNode.call(form), key);
  return typeof value === 'string' ? value : '';
}

// Not named: mounting a form logs nothing
export const enhance = fn(
  (formElement: HTMLFormElement, submit: SubmitFunction = () => undefined) => {
    // `destroy` aborts the submissions in flight, so a late result doesn't change the next story
    const controllers = new Set<AbortController>();
    const life = { destroyed: false };

    const fallback = async (
      signal: AbortSignal,
      result: ActionResult,
      options: UpdateOptions = {},
    ) => {
      const stopped = (): boolean => signal.aborted || life.destroyed;
      if (stopped()) return;
      const reset = options.reset ?? true;
      const shouldRefresh =
        options.refreshAll ?? options.invalidateAll ?? result.type === 'success';
      if (result.type === 'success' && reset) HTMLFormElement.prototype.reset.call(formElement);
      if (shouldRefresh && result.type !== 'redirect') await refreshAll();
      // The refresh is awaited: the story may have ended meanwhile
      if (!stopped()) await applyAction(result);
    };

    const submitWith = async (controller: AbortController, submission: FormSubmission) => {
      const { signal } = controller;
      const flags = { cancelled: false };
      const onResult: SubmitCallback =
        (await submit({
          ...submission,
          cancel: () => {
            flags.cancelled = true;
          },
          controller,
        })) ?? (({ result }) => fallback(signal, result));
      if (flags.cancelled || signal.aborted) return;
      let result: ActionResult;
      try {
        result = await formAction(submission);
      } catch (error) {
        result = { type: 'error', status: 500, error };
      }
      if (isAborted(signal)) return;
      await onResult({
        action: submission.action,
        formData: submission.formData,
        formElement: submission.formElement,
        result,
        update: (options) => fallback(signal, result, options),
      });
    };

    const handleSubmit = async (event: Event) => {
      const submitter = submitterOf(event);
      const method =
        submitter?.hasAttribute('formmethod') === true
          ? submitter.formMethod
          : formAttribute(formElement, 'method');
      // Like SvelteKit, only `method="post"` forms
      if (method !== 'post') return;
      event.preventDefault();
      const target = new URL(
        submitter?.hasAttribute('formaction') === true
          ? submitter.formAction
          : formAttribute(formElement, 'action'),
      );
      const formData = new FormData(formElement, submitter);
      const controller = new AbortController();
      controllers.add(controller);
      try {
        await submitWith(controller, { action: target, formData, formElement, submitter });
      } finally {
        controllers.delete(controller);
      }
    };
    const listener = (event: Event): void => {
      void handleSubmit(event);
    };

    HTMLFormElement.prototype.addEventListener.call(formElement, 'submit', listener);
    return {
      destroy(): void {
        life.destroyed = true;
        controllers.forEach((controller) => {
          controller.abort();
        });
        HTMLFormElement.prototype.removeEventListener.call(formElement, 'submit', listener);
      },
    };
  },
);

noteConfiguration(formAction, applyAction, deserialize, enhance);
