<script lang="ts">
  type Tab = { id: string; label: string; content: string };
  let {
    tabs,
    initial,
    onChange,
  }: { tabs: Tab[]; initial?: string; onChange?: (id: string) => void } = $props();
  let current = $state(initial ?? tabs[0]?.id);
  const active = $derived(tabs.find((t) => t.id === current) ?? tabs[0]);
</script>

<div class="tabs">
  <div class="tabs__list" role="tablist">
    {#each tabs as t (t.id)}
      <button
        type="button"
        role="tab"
        id="tab-{t.id}"
        class="tabs__tab"
        aria-selected={t.id === active?.id}
        aria-controls="panel-{t.id}"
        onclick={() => {
          current = t.id;
          onChange?.(t.id);
        }}>{t.label}</button
      >
    {/each}
  </div>
  {#if active}<div
      class="tabs__panel"
      role="tabpanel"
      id="panel-{active.id}"
      aria-labelledby="tab-{active.id}"
    >
      {active.content}
    </div>{/if}
</div>
