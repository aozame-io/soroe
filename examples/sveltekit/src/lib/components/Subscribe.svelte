<script lang="ts">
  // $app/stores（古い書き方）と use:enhance を使うフォーム
  import { enhance } from '$app/forms';
  import { page } from '$app/stores';

  let message = $state('');
</script>

<form
  method="POST"
  action="?/subscribe"
  use:enhance={() => async ({ result }) => {
    message = result.type === 'success' ? '登録しました' : '登録できませんでした';
  }}
>
  <label>メール <input name="email" type="email" required /></label>
  <button>登録</button>
  {#if message}<p role="status">{message}</p>{/if}
  <small>{$page.url.pathname}</small>
</form>
