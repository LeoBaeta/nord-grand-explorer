<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title: string;
    subtitle?: string;
    open: boolean;
    ontoggle: () => void;
    children: Snippet;
  }

  let { title, subtitle, open, ontoggle, children }: Props = $props();
</script>

<section class="deep-card" class:open>
  <button type="button" class="deep-head" onclick={ontoggle} aria-expanded={open}>
    <div class="deep-left">
      <span class="layer-badge">Layer 2 · Deep Dive</span>
      <span class="deep-title">{title}</span>
      {#if subtitle}
        <span class="deep-sub">{subtitle}</span>
      {/if}
    </div>
    <span class="chevron mono">{open ? 'Hide ▴' : 'Expand ▾'}</span>
  </button>
  {#if open}
    <div class="deep-body">
      {@render children()}
    </div>
  {/if}
</section>

<style>
  .deep-card {
    background: var(--bg-surface);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-lg);
    overflow: hidden;
  }

  .deep-head {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 16px;
    border: none;
    background: transparent;
    color: var(--text-primary);
    text-align: left;
  }

  .deep-head:hover {
    background: color-mix(in srgb, var(--bg-elevated) 55%, transparent);
  }

  .deep-left {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }

  .deep-title {
    font-size: 13px;
    font-weight: 600;
  }

  .deep-sub {
    font-size: 11.5px;
    color: var(--text-muted);
  }

  .chevron {
    font-size: 11px;
    color: var(--text-secondary);
    flex-shrink: 0;
  }

  .deep-body {
    border-top: 1px solid var(--border-subtle);
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
</style>
