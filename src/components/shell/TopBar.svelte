<script lang="ts">
  import { historyStore, pianoStore, syncCoordinator, uiStore } from '../../state/app.svelte';

  const diffCount = $derived(historyStore.diffIdsAgainstOtherSlot(pianoStore.values).size);

  const statusBadge = $derived.by(() => {
    switch (syncCoordinator.status) {
      case 'connected':
        return { label: 'Nord Grand Live', cls: 'live' };
      case 'demo':
        return { label: 'Demo Mode', cls: 'demo' };
      case 'connecting':
        return { label: 'Connecting…', cls: 'warn' };
      case 'denied':
        return { label: 'MIDI Denied', cls: 'err' };
      case 'unsupported':
        return { label: 'No Web MIDI', cls: 'err' };
      default:
        return { label: 'Disconnected', cls: 'warn' };
    }
  });

  function toggleHardwareConnection() {
    if (syncCoordinator.mode === 'demo') {
      void syncCoordinator.connectHardware();
    } else {
      syncCoordinator.switchToDemo();
    }
  }
</script>

<header class="topbar">
  <div class="brand-group">
    <div class="logo-mark">NG</div>
    <div class="brand-text">
      <span class="brand-title">Nord Grand Explorer</span>
      <span class="brand-sub mono">
        <span class="slot-code">{pianoStore.currentSlotLabel}</span>
        {#if pianoStore.edited}<span class="edit-flag" title="Edited (unsaved on hardware)">E</span>{/if}
        · {pianoStore.programTitle} · Ch {syncCoordinator.midiChannel}
      </span>
    </div>
  </div>

  <div class="midi-group">
    <button
      type="button"
      class="conn-pill {statusBadge.cls}"
      onclick={toggleHardwareConnection}
      title={syncCoordinator.mode === 'demo'
        ? 'Click to connect physical Clavia Nord Grand via Web MIDI'
        : 'Connected to hardware — click to switch back to offline Demo Mode'}
    >
      <span class="dot"></span>
      <span>{statusBadge.label}</span>
    </button>

    <button
      type="button"
      class="btn btn-sm"
      onclick={() => syncCoordinator.pushAll(true)}
      title="Push current Piano/Sample selection and all panel CCs to Nord Grand"
    >
      Push All
    </button>
    <button
      type="button"
      class="btn btn-sm btn-danger"
      onclick={() => syncCoordinator.sendPanic()}
      title="Panic: Send All Notes Off + Sustain/Pedal Reset"
    >
      Panic
    </button>
  </div>

  <div class="actions-group">
    <div class="ab-group" title="A/B Compare — switches slots and transmits only changed CCs">
      <button
        type="button"
        class="ab-btn"
        class:active={historyStore.activeSlot === 'A'}
        onclick={() => {
          if (historyStore.activeSlot !== 'A') syncCoordinator.toggleCompare();
        }}
      >
        A
      </button>
      <button
        type="button"
        class="ab-btn"
        class:active={historyStore.activeSlot === 'B'}
        onclick={() => {
          if (historyStore.activeSlot !== 'B') syncCoordinator.toggleCompare();
        }}
      >
        B
      </button>
      <button
        type="button"
        class="ab-copy"
        onclick={() =>
          historyStore.copyToSlot(
            historyStore.activeSlot === 'A' ? 'B' : 'A',
            pianoStore.snapshot(),
          )}
        title={`Copy current ${historyStore.activeSlot} to ${historyStore.activeSlot === 'A' ? 'B' : 'A'}`}
      >
        →{historyStore.activeSlot === 'A' ? 'B' : 'A'}
      </button>
      {#if diffCount > 0}
        <span class="diff-pill mono" title="{diffCount} parameters differ from other compare slot">
          Δ{diffCount}
        </span>
      {/if}
    </div>

    <div class="undo-group">
      <button
        type="button"
        class="btn btn-sm"
        disabled={!historyStore.canUndo}
        onclick={() => syncCoordinator.undo()}
        title="Undo (Ctrl+Z)"
      >
        ↶
      </button>
      <button
        type="button"
        class="btn btn-sm"
        disabled={!historyStore.canRedo}
        onclick={() => syncCoordinator.redo()}
        title="Redo (Ctrl+Shift+Z)"
      >
        ↷
      </button>
    </div>

    <button
      type="button"
      class="search-trigger"
      onclick={() => (uiStore.commandPaletteOpen = true)}
      title="Jump to any Nord Grand parameter or CC (Ctrl+K)"
    >
      <span>Search params / CC…</span>
      <kbd class="mono">Ctrl K</kbd>
    </button>
  </div>
</header>

<style>
  .topbar {
    height: var(--topbar-h);
    background: var(--bg-rail);
    border-bottom: 1px solid var(--border-subtle);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 14px;
    gap: 12px;
    flex-shrink: 0;
  }

  .brand-group {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .logo-mark {
    width: 31px;
    height: 31px;
    border-radius: 7px;
    background: linear-gradient(140deg, #dc2626, #991b1b);
    border: 1px solid rgba(255, 255, 255, 0.16);
    color: #fff;
    font-weight: 800;
    font-size: 12px;
    letter-spacing: 0.04em;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    box-shadow: 0 2px 10px rgba(220, 38, 38, 0.35);
  }

  .brand-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .brand-title {
    font-size: 13px;
    font-weight: 700;
    letter-spacing: -0.01em;
    color: var(--text-primary);
    line-height: 1.1;
  }

  .brand-sub {
    font-size: 11px;
    color: var(--text-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .slot-code {
    color: var(--oled-amber);
    font-weight: 700;
  }

  .edit-flag {
    display: inline-block;
    margin-left: 3px;
    padding: 0 4px;
    border-radius: 3px;
    background: rgba(239, 68, 68, 0.25);
    color: #fca5a5;
    font-size: 10px;
    font-weight: 700;
  }

  .midi-group,
  .actions-group {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .conn-pill {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    height: 26px;
    padding: 0 10px;
    border-radius: 999px;
    border: 1px solid var(--border-default);
    background: var(--bg-elevated);
    font-size: 11px;
    font-weight: 600;
  }

  .conn-pill .dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
  }

  .conn-pill.live .dot {
    background: var(--status-ok);
    box-shadow: 0 0 6px var(--status-ok);
  }

  .conn-pill.demo .dot {
    background: var(--status-demo);
  }

  .conn-pill.warn .dot {
    background: var(--status-warn);
  }

  .conn-pill.err .dot {
    background: var(--status-err);
  }

  .ab-group {
    display: inline-flex;
    align-items: center;
    background: var(--bg-canvas);
    border: 1px solid var(--border-default);
    border-radius: var(--radius-sm);
    padding: 2px;
    gap: 2px;
  }

  .ab-btn,
  .ab-copy {
    border: none;
    background: transparent;
    color: var(--text-secondary);
    font-size: 11px;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 3px;
  }

  .ab-btn.active {
    background: var(--nord-red-bright);
    color: #fff;
  }

  .ab-copy:hover {
    background: var(--bg-elevated);
    color: var(--text-primary);
  }

  .diff-pill {
    font-size: 10px;
    color: var(--status-warn);
    padding: 0 5px;
    font-weight: 700;
  }

  .undo-group {
    display: inline-flex;
    gap: 3px;
  }

  .search-trigger {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    height: 28px;
    padding: 0 10px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-default);
    background: var(--bg-canvas);
    color: var(--text-muted);
    font-size: 12px;
  }

  .search-trigger:hover {
    border-color: var(--border-strong);
    color: var(--text-secondary);
  }

  .search-trigger kbd {
    font-size: 10px;
    padding: 1px 5px;
    border-radius: 3px;
    background: var(--bg-elevated);
    border: 1px solid var(--border-subtle);
    color: var(--text-secondary);
  }
</style>
