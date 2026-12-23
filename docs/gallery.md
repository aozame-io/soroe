# Gallery

Catalogs to open and try, all built with Soroe. The first group holds the stories of well-known open-source
projects, written for Storybook. The second shows one catalog with ten [themes](./configure/theming.md) for Soroe's own
screens. The third is made from the [`examples/`](../examples) folder; [Live examples](./examples.md) lists every one of
those.

::: info Unofficial builds
We built the open-source catalogs ourselves, from the public repositories, to show that their stories work in
Soroe. The projects do not use, review or endorse Soroe. Names and trademarks belong to their owners. Each
catalog comes with the licenses and notices of everything in it, and some stories load images from other sites.

If you maintain one of these projects and want its catalog changed or removed, open an
[issue](https://github.com/aozame-io/soroe/issues/new/choose) or contact
[aozame-io](https://github.com/aozame-io) on GitHub.
:::

<div class="soroe-github-only">

The cards are on the [website](https://aozame-io.github.io/soroe/gallery), not in this file on GitHub.

</div>

<CatalogGallery />

## How they are built

Each open-source catalog is built from a fixed commit. Its `.storybook/main` is replaced with a
`soroe.config.ts` that has the same stories and preview file, and the stories stay as they are. The configurations
are in [`bench/oss/overlays`](../bench/oss/overlays), with the
[few fixes](../bench/oss/README.md#project-patches-applied-for-both-tools) the projects needed. To do this with your
own project, see [Migrate from Storybook](./migration.md).
