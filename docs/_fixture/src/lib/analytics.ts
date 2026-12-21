/** Sends an event to the analytics backend. Stories replace it with `__mocks__/analytics.ts`. */
export function track(event: string): void {
  void fetch('/analytics', { method: 'POST', body: event });
}
