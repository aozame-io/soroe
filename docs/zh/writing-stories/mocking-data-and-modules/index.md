# 模拟数据和模块

组件常常依赖目录中没有的东西：后端、已登录的用户、应用框架的路由器、上下文 provider 等。故事用替身代替这些依赖，从而可以随时展示每一种
状态。

| 依赖                                   | 方法                                                                      |
| -------------------------------------- | ------------------------------------------------------------------------- |
| 通过 props 传入的数据                  | 普通的 [args](../args.md)；异步的值用[加载器](../loaders.md)              |
| HTTP 请求（`fetch`、`XMLHttpRequest`） | [模拟网络请求](./mocking-network-requests.md)                             |
| 从自己的模块导入的函数                 | [模拟模块](./mocking-modules.md)                                          |
| 上下文 provider（主题、store、i18n）   | [模拟 provider](./mocking-providers.md)                                   |
| Next.js、Nuxt 或 SvelteKit 的模块      | 已内置于[框架预设](../../get-started/frameworks/index.md#meta-frameworks) |

<!-- translated from: c10bea2515ea -->
