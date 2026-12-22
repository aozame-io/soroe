<script lang="ts">
  import Button from './Button.svelte';

  type Props = {
    title: string;
    body: string;
    confirmLabel?: string;
    destructive?: boolean;
    onConfirm?: () => void;
    onClose?: () => void;
  };
  let {
    title,
    body,
    confirmLabel = 'Confirm',
    destructive = false,
    onConfirm,
    onClose,
  }: Props = $props();
  const id = $props.id();
</script>

<div class="modal-backdrop">
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby={id}>
    <h2 {id} class="modal__title">{title}</h2>
    <p>{body}</p>
    <div class="modal__footer">
      <Button label="Cancel" onClick={onClose} />
      <Button
        label={confirmLabel}
        variant={destructive ? 'danger' : 'primary'}
        onClick={onConfirm}
      />
    </div>
  </div>
</div>
