# Mocking data and modules

Components often depend on things a catalog cannot provide: a backend, a signed-in user, the router of
an application framework, a context provider. Stories replace those dependencies with stand-ins so
each state can be shown on demand.

| Dependency                                | Approach                                                                                  |
| ----------------------------------------- | ----------------------------------------------------------------------------------------- |
| Data passed as props                      | Plain [args](../args.md), or [loaders](../loaders.md) for async values                    |
| HTTP requests (`fetch`, `XMLHttpRequest`) | [Mocking network requests](./mocking-network-requests.md)                                 |
| Functions imported from your own modules  | [Mocking modules](./mocking-modules.md)                                                   |
| Context providers (theme, store, i18n)    | [Mocking providers](./mocking-providers.md)                                               |
| Next.js, Nuxt or SvelteKit modules        | Built into the [framework presets](../../get-started/frameworks/index.md#meta-frameworks) |
