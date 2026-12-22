// ストーリーでは動かない（動くと最初の表示がサインインの画面に移る）
export default defineNuxtRouteMiddleware((to) => (to.path === '/sign-in' ? undefined : '/sign-in'));
