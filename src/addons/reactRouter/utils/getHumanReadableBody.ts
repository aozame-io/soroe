// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/addons/reactRouter/LICENSE). Changed for web-catalog: stricter types,
// and web-catalog's preview API instead of Storybook's.
import { getFormDataSummary } from './getFormDataSummary';

/** The body of a request, as the React Router panel shows it. */
export async function getHumanReadableBody(request: Request): Promise<unknown> {
  const requestClone = request.clone();
  const contentType = requestClone.headers.get('content-type') ?? '';

  if (contentType.startsWith('text')) return requestClone.text();
  if (contentType.startsWith('application/json')) return requestClone.json();
  if (
    contentType.startsWith('multipart/form-data') ||
    contentType.startsWith('application/x-www-form-urlencoded')
  ) {
    return getFormDataSummary(await requestClone.formData());
  }
  return undefined;
}
