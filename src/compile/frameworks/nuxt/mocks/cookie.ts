/** `useCookie()`: a ref per name that starts from `parameters.nuxt.cookies`, not the browser's. */
import { ref, type Ref } from 'vue';

import { frameworkParameters, onEnterStory, recordParam } from '../../shared';

const cookies = new Map<string, Ref<unknown>>();
onEnterStory(() => cookies.clear());

export function useCookie<T = string | undefined>(
  name: string,
  options: { default?: () => T | Ref<T> } = {},
): Ref<T> {
  let found = cookies.get(name);
  if (found === undefined) {
    const values = recordParam(frameworkParameters('nuxt'), 'cookies');
    found = ref<unknown>(Object.hasOwn(values, name) ? values[name] : options.default?.());
    cookies.set(name, found);
  }
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- cookie の値の型は呼び出し側が型引数で決める
  return found as Ref<T>;
}
