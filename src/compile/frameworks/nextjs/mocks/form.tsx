/** @jsxRuntime automatic */
/** @jsxImportSource react */
/**
 * `next/form`: a `<form>` whose GET navigation goes to the story's mocked router (the App Router's
 * with `appDirectory`, else the Pages Router's) instead of leaving the story.
 */
import type { FormHTMLAttributes, ReactNode, SubmitEvent } from 'react';

import { addBasePath } from './link';
import { mountedAppRouter } from './navigation';
import { mountedPagesRouter } from './router';

export type FormProps = Omit<FormHTMLAttributes<HTMLFormElement>, 'action'> & {
  action: string | ((formData: FormData) => void | Promise<void>);
  replace?: boolean | undefined;
  scroll?: boolean | undefined;
  prefetch?: boolean | undefined;
};

export default function Form(props: FormProps): ReactNode {
  const { action: given, replace, scroll, prefetch: _prefetch, onSubmit, ...rest } = props;
  if (typeof given !== 'string') return <form {...rest} action={given} onSubmit={onSubmit} />;
  const action = addBasePath(given);
  const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    onSubmit?.(e);
    if (e.defaultPrevented) return;
    e.preventDefault();
    const entries = [...new FormData(e.currentTarget)].map(([k, v]): [string, string] => [
      k,
      typeof v === 'string' ? v : v.name,
    ]);
    const url = `${action}?${new URLSearchParams(entries).toString()}`;
    const options = scroll === undefined ? undefined : { scroll };
    const app = mountedAppRouter();
    const method = replace === true ? 'replace' : 'push';
    if (app === undefined) void mountedPagesRouter()?.[method](url, undefined, options);
    else if (options === undefined) app[method](url);
    else app[method](url, options);
  };
  return <form {...rest} action={action} onSubmit={handleSubmit} />;
}
