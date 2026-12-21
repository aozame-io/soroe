// API mocks for the stories. Same handler code runs under both tools:
// web-catalog's built-in msw addon, and msw + msw-storybook-addon in Storybook.
import { delay, http, HttpResponse } from 'web-catalog/msw';

import { users } from './data';

export const usersOk = [http.get('/api/users', () => HttpResponse.json(users))];
export const usersEmpty = [http.get('/api/users', () => HttpResponse.json([]))];
export const usersError = [http.get('/api/users', () => new HttpResponse(null, { status: 500 }))];
export const usersLoading = [
  http.get('/api/users', async () => {
    await delay('infinite');
    return HttpResponse.json([]);
  }),
];
