/** Attributes of the browser's invoker commands. React has no types for them yet. */
export function command(opens?: string, closes?: string): Record<string, string> {
  if (opens !== undefined) return { command: 'show-modal', commandfor: opens };
  if (closes !== undefined) return { command: 'close', commandfor: closes };
  return {};
}
