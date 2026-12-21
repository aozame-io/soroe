/** Sends usage events to the analytics backend. Replaced by `__mocks__/analytics.ts` in the catalog. */
export function track(event: string, data: Record<string, unknown> = {}): void {
  navigator.sendBeacon('/analytics', JSON.stringify({ event, ...data }));
}
