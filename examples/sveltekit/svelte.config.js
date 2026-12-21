// SvelteKit の設定。カタログは kit.alias と kit.files.lib だけを読む（アダプタなどは読み込めなくてもよい）
export default {
  kit: {
    alias: { $ui: 'src/lib/components' },
  },
};
