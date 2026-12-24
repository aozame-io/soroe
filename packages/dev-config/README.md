# @soroe/dev-config

The lint and format rules shared by the repositories of aozame-io. These are for developing them:
you do not need this package to use Soroe.

`.oxlintrc.json` takes the rules by the path of the file. `ignorePatterns` are not inherited, so
write them in your own file:

```json
{
  "extends": ["./node_modules/@soroe/dev-config/oxlint.json"],
  "ignorePatterns": ["dist"]
}
```

`oxfmt.config.ts` imports the options. A JSON config cannot: `extends` in `.oxfmtrc.json` is ignored
without a word.

```ts
import shared from '@soroe/dev-config/oxfmt';

export default { ...shared, ignorePatterns: ['dist'] };
```
