<script lang="ts">
  type Props = {
    label: string;
    name?: string;
    type?: 'text' | 'email' | 'password';
    value?: string;
    placeholder?: string;
    hint?: string;
    error?: string;
    onInput?: (value: string) => void;
  };
  let { label, name, type = 'text', value, placeholder, hint, error, onInput }: Props = $props();
  const id = $props.id();
  const describedBy = $derived(error ? `${id}-error` : hint ? `${id}-hint` : undefined);
</script>

<label class="field">
  <span class="field__label">{label}</span>
  <input
    class="field__input"
    {name}
    {type}
    {value}
    {placeholder}
    aria-invalid={error ? true : undefined}
    aria-describedby={describedBy}
    oninput={(e) => onInput?.(e.currentTarget.value)}
  />
  {#if error}<span id="{id}-error" class="field__error">{error}</span>{:else if hint}<span
      id="{id}-hint"
      class="field__hint">{hint}</span
    >{/if}
</label>
