/** Nuxt's built-in components for the catalog (`<NuxtLink>`, `<ClientOnly>`, `<NuxtImg>`...). */
import { computed, defineComponent, h, type PropType } from 'vue';

import { navigateTo } from './app';
import { route, targetPath, type RouteTarget } from './route';

const EXTERNAL = /^(?:[a-z][a-z\d+.-]*:|\/\/)/iu;

export const NuxtLink = defineComponent({
  name: 'NuxtLink',
  props: {
    to: { type: [String, Object] as PropType<RouteTarget>, default: undefined },
    href: { type: [String, Object] as PropType<RouteTarget>, default: undefined },
    replace: Boolean,
    external: Boolean,
    target: { type: String, default: undefined },
    rel: { type: String, default: undefined },
    activeClass: { type: String, default: 'router-link-active' },
    exactActiveClass: { type: String, default: 'router-link-exact-active' },
    prefetch: { type: Boolean, default: undefined },
    noPrefetch: Boolean,
    custom: Boolean,
  },
  setup(props, { slots }) {
    const href = computed(() => targetPath(props.to ?? props.href ?? '/'));
    const exact = computed(() => route.path === href.value.split(/[?#]/u)[0]);
    const active = computed(
      () => exact.value || (href.value !== '/' && route.path.startsWith(href.value)),
    );
    const external = computed(() => props.external || EXTERNAL.test(href.value));
    const navigate = (e?: MouseEvent): void => {
      if (external.value || e?.metaKey === true || e?.ctrlKey === true || e?.shiftKey === true)
        return;
      e?.preventDefault();
      void navigateTo(href.value, { replace: props.replace });
    };
    return () => {
      if (props.custom)
        return slots['default']?.({
          href: href.value,
          navigate,
          isActive: active.value,
          isExactActive: exact.value,
        });
      return h(
        'a',
        {
          href: href.value,
          target: props.target,
          rel: props.rel ?? (external.value ? 'noopener noreferrer' : undefined),
          class: { [props.activeClass]: active.value, [props.exactActiveClass]: exact.value },
          'aria-current': exact.value ? 'page' : undefined,
          onClick: navigate,
        },
        slots['default']?.(),
      );
    };
  },
});

/** A component that only renders its default slot. */
const slotOnly = (name: string) =>
  defineComponent({
    name,
    setup(_, { slots }) {
      return () => slots['default']?.();
    },
  });

export const ClientOnly = slotOnly('ClientOnly');
export const DevOnly = slotOnly('DevOnly');

/** `@nuxt/image`: a plain `<img>`. */
const image = (name: string) =>
  defineComponent({
    name,
    props: {
      src: { type: String, required: true },
      width: [String, Number],
      height: [String, Number],
    },
    setup(props, { attrs }) {
      return () =>
        h('img', {
          ...attrs,
          src: props.src,
          width: props.width,
          height: props.height,
          loading: 'lazy',
        });
    },
  });

export const NuxtImg = image('NuxtImg');
export const NuxtPicture = image('NuxtPicture');

/** Page/layout outlets have nothing to show inside a component catalog: they render their slot. */
export const NuxtPage = defineComponent({
  name: 'NuxtPage',
  setup(_, { slots }) {
    return () => slots['default']?.() ?? h('div', { 'data-nuxt-page': '' });
  },
});

export const NuxtLayout = slotOnly('NuxtLayout');

const empty = (name: string) => defineComponent({ name, render: () => null });

export const NuxtLoadingIndicator = empty('NuxtLoadingIndicator');
export const NuxtRouteAnnouncer = empty('NuxtRouteAnnouncer');
