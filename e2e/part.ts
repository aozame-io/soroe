/**
 * Selector for a part of the catalog UI by its class in the CSS Module that styles it
 * (`src/client/manager/*.module.css`). Bun puts a hash after the name, so this is the one place that
 * knows what the class looks like in the browser. Najimu's parts have fixed names (`.soroe-badge-dot`).
 * Prefer a role and a name where the part has one.
 */
export const part = (name: string): string => `:is([class^="${name}_"], [class*=" ${name}_"])`;
