<script lang="ts">
  import { pianoStore, syncCoordinator, uiStore } from '../../state/app.svelte';

  const latest = $derived(
    pianoStore.midiLog.length > 0 ? pianoStore.midiLog[pianoStore.midiLog.length - 1] : null,
  );
</script>

<footer class="status-strip">
  <div class="status-left mono">
    {#if syncCoordinator.errorMessage}
      <span class="err">{syncCoordinator.errorMessage}</span>
    {:else if latest}
      <span class="dir" class:tx={latest.direction === 'tx'}>{latest.direction.toUpperCase()}</span>
      <span class="msg">{latest.summary}</span>
    {:else}
      <span class="muted">Ready · Virtual Nord Grand active</span>
    {/if}
  </div>

  <div class="status-right">
    {#if syncCoordinator.lastIncomingCC}
      <span class="rx-pill mono" title="Latest incoming CC from hardware">
        RX CC#{syncCoordinator.lastIncomingCC.cc}={syncCoordinator.lastIncomingCC.value}
      </span>
    {/if}
    <button
      type="button"
      class="log-btn"
      onclick={() => (uiStore.midiDrawerOpen = !uiStore.midiDrawerOpen)}
    >
      MIDI Log ({pianoStore.midiLog.length}) {uiStore.midiDrawerOpen ? '▾' : '▴'}
    </button>
  </div>
</footer>

{#if uiStore.midiDrawerOpen}
  <div class="log-drawer">
    <div class="log-drawer-head">
      <span class="studio-card-title">Live MIDI CC / Program Change Monitor</span>
      <button type="button" class="btn btn-sm" onclick={() => pianoStore.clearLog()}>Clear</button>
    </div>
    <div class="log-rows mono">
      {#each [...pianoStore.midiLog].reverse() as entry (entry.id)}
        <div class="log-row">
          <span class="dir" class:tx={entry.direction === 'tx'}>{entry.direction.toUpperCase()}</span>
          <span class="sum">{entry.summary}</span>
          <span class="hex">{entry.hex}</span>
        </div>
      {:else}
        <div class="muted">No MIDI activity yet.</div>
      {/each}
    </div>
  </div>
{/if}

<style>
  .status-strip {
    height: var(--status-h);
    background: var(--bg-rail);
    border-top: 1px solid var(--border-subtle);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 14px;
    font-size: 11px;
    flex-shrink: 0;
  }

  .status-left,
  .status-right {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .dir {
    font-size: 10px;
    font-weight: 700;
    padding: 1px 5px;
    border-radius: 3px;
    background: rgba(34, 197, 94, 0.22);
    color: #4ade80;
  }

  .dir.tx {
    background: rgba(239, 68, 68, 0.22);
    color: #fca5a5;
  }

  .msg {
    color: var(--text-secondary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .rx-pill {
    font-size: 10px;
    padding: 1px 6px;
    border-radius: 4px;
    background: rgba(56, 189, 248, 0.16);
    color: var(--accent-synth);
  }

  .err {
    color: var(--status-err);
  }

  .muted {
    color: var(--text-muted);
  }

  .log-btn {
    border: none;
    background: transparent;
    color: var(--text-secondary);
    font-size: 11px;
    padding: 2px 6px;
    border-radius: 4px;
  }

  .log-btn:hover {
    background: var(--bg-elevated);
    color: var(--text-primary);
  }

  .log-drawer {
    height: 170px;
    background: var(--bg-canvas);
    border-top: 1px solid var(--border-default);
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
  }

  .log-drawer-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 6px 14px;
    border-bottom: 1px solid var(--border-subtle);
  }

  .log-rows {
    flex: 1;
    overflow-y: auto;
    padding: 6px 14px;
    font-size: 11px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .log-row {
    display: grid;
    grid-template-columns: 32px 1fr auto;
    gap: 10px;
    align-items: center;
  }

  .sum {
    color: var(--text-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .hex {
    color: var(--text-muted);
  }
</style>
