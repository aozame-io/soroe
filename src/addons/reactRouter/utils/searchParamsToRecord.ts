// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/addons/reactRouter/LICENSE). Changed for web-catalog: stricter types,
// and web-catalog's preview API instead of Storybook's.
export function searchParamsToRecord(searchParams: URLSearchParams) {
  const result: Record<string, string | string[]> = {};

  searchParams.forEach((value, key) => {
    const currentValue = result[key];
    if (typeof currentValue === 'string') {
      result[key] = [currentValue, value];
      return;
    }

    if (Array.isArray(currentValue)) {
      result[key] = [...currentValue, value];
      return;
    }

    result[key] = value;
  });

  return result;
}
