<script lang="ts">
  import { pianoStore, uiStore } from '../../state/app.svelte';

  let query = $state('');
  let selectedIdx = $state(0);
  let inputEl: HTMLInputElement | undefined = $state();

  const results = $derived(pianoStore.registry.search(query, 24));

  $effect(() => {
    if (uiStore.commandPaletteOpen) {
      query = '';
      selectedIdx = 0;
      setTimeout(() => inputEl?.focus(), 10);
    }
  });

  function selectResult(idx: number) {
    const def = results[idx];
    if (!def) return;
    uiStore.commandPaletteOpen = false;
    uiStore.jumpToParam(def.view, def.id, def.layer);
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      uiStore.commandPaletteOpen = false;
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      selectedIdx = Math.min(results.length - 1, selectedIdx + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      selectedIdx = Math.max(0, selectedIdx - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      selectResult(selectedIdx);
    }
  }
</script>

{#if uiStore.commandPaletteOpen}
  <div class="backdrop" role="presentation" onclick={() => (uiStore.commandPaletteOpen = false)}>
    <div
      class="palette"
      role="dialog"
      aria-modal="true"
      aria-label="Search Nord Grand parameters"
      tabindex="-1"
      onclick={(e) => e.stopPropagation()}
      onkeydown={onKeyDown}
    >
      <div class="input-row">
        <input
          bind:this={inputEl}
          type="text"
          class="search-input"
          placeholder="Search any Nord Grand parameter or CC# (e.g. reverb, dyno, eq, cc40)…"
          bind:value={query}
          oninput={() => (selectedIdx = 0)}
        />
        <kbd class="mono">ESC</kbd>
      </div>

      <div class="results">
        {#each results as def, idx (def.id)}
          <button
            type="button"
            class="res-row"
            class:selected={idx === selectedIdx}
            onclick={() => selectResult(idx)}
            onmouseenter={() => (selectedIdx = idx)}
          >
            <div class="res-main">
              <span class="res-label">{def.label}</span>
              <span class="res-meta mono">
                {def.view.toUpperCase()} · {def.section}
                {#if def.cc !== undefined} · CC#{def.cc}{/if}
              </span>
            </div>
            <span class="res-val mono">
              {pianoStore.registry.formatValue(def, pianoStore.getNumber(def.id))}
            </span>
          </button>
        {:else}
          <div class="empty">No matching Nord Grand parameters.</div>
        {/each}
      </div>
    </div>
  </div>
{/if}

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    background: rgba(5, 7, 11, 0.72);
    backdrop-filter: blur(4px);
    display: flex;
    justify-content: center;
    align-items: flex-start;
    padding-top: 11vh;
    z-index: 200;
  }

  .palette {
    width: min(600px, 92vw);
    background: var(--bg-surface);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-lg);
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.65);
    overflow: hidden;
  }

  .input-row {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 14px;
    border-bottom: 1px solid var(--border-subtle);
  }

  .search-input {
    flex: 1;
    border: none;
    background: transparent;
    color: var(--text-primary);
    font-size: 14px;
    outline: none;
  }

  .input-row kbd {
    font-size: 10px;
    padding: 2px 6px;
    border-radius: 4px;
    background: var(--bg-elevated);
    border: 1px solid var(--border-subtle);
    color: var(--text-muted);
  }

  .results {
    max-height: 360px;
    overflow-y: auto;
    padding: 6px;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .res-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 8px 10px;
    border-radius: var(--radius-sm);
    border: none;
    background: transparent;
    text-align: left;
  }

  .res-row.selected {
    background: color-mix(in srgb, var(--nord-red-bright) 18%, var(--bg-elevated));
  }

  .res-main {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .res-label {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--text-primary);
  }

  .res-meta {
    font-size: 10.5px;
    color: var(--text-muted);
  }

  .res-val {
    font-size: 11px;
    color: var(--oled-amber);
    font-weight: 600;
  }

  .empty {
    padding: 24px;
    text-align: center;
    color: var(--text-muted);
  }
</style>
