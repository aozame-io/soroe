<script lang="ts">
  import { createRating } from './ratingState.svelte';

  type Props = {
    label: string;
    max?: number;
    initial?: number;
    readonly?: boolean;
    color?: string;
    onrate?: (value: number) => void;
  };

  let {
    label,
    max = 5,
    initial = 0,
    readonly = false,
    color = '#ff3e00',
    onrate,
  }: Props = $props();

  const rating = createRating(initial, max);
  const stars = $derived(Array.from({ length: max }, (_, i) => i + 1));

  function pick(value: number): void {
    if (readonly) return;
    rating.set(value);
    onrate?.(value);
  }
</script>

<div class="rating" role="radiogroup" aria-label={label} style:--color={color}>
  <span class="label">{label}</span>
  {#each stars as star (star)}
    <button
      type="button"
      role="radio"
      aria-checked={rating.value === star}
      aria-label={`${star} of ${max}`}
      class:on={star <= rating.shown}
      disabled={readonly}
      onclick={() => pick(star)}
      onmouseenter={() => rating.hover(star)}
      onmouseleave={() => rating.hover(undefined)}>★</button
    >
  {/each}
  <output>{rating.value} / {max}</output>
</div>

<style>
  .rating {
    display: inline-flex;
    gap: 2px;
    align-items: center;
    font: 14px system-ui;
  }

  .label {
    margin-right: 8px;
    font-weight: 600;
  }

  button {
    padding: 0;
    font-size: 24px;
    line-height: 1;
    color: #d0d4da;
    cursor: pointer;
    background: none;
    border: 0;
  }

  button.on {
    color: var(--color);
  }

  button:disabled {
    cursor: default;
  }

  output {
    margin-left: 8px;
    color: #6b7280;
  }
</style>
