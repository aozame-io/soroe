<script lang="ts">
  type Props = {
    label: string;
    variant?: 'primary' | 'secondary' | 'danger';
    size?: 'sm' | 'md' | 'lg';
    disabled?: boolean;
    loading?: boolean;
    type?: 'button' | 'submit';
    onClick?: () => void;
  };
  let {
    label,
    variant = 'secondary',
    size = 'md',
    disabled = false,
    loading = false,
    type = 'button',
    onClick,
  }: Props = $props();
</script>

<button
  {type}
  class="btn btn--{variant} btn--{size}"
  disabled={disabled || loading}
  aria-busy={loading}
  onclick={() => onClick?.()}
>
  {#if loading}<span class="spinner" aria-hidden="true"></span>{/if}
  {label}
</button>
