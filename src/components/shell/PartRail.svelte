<script lang="ts">
  import type { ViewId } from '../../schema';
  import { pianoStore, uiStore } from '../../state/app.svelte';

  interface NavItem {
    readonly id: ViewId;
    readonly label: string;
    readonly accent: string;
    readonly group: 'engines' | 'tools';
  }

  const NAV_ITEMS: readonly NavItem[] = [
    { id: 'program', label: 'Program & Stage', accent: 'var(--accent-program)', group: 'engines' },
    { id: 'piano', label: 'Piano Engine', accent: 'var(--accent-piano)', group: 'engines' },
    { id: 'synth', label: 'Sample Synth', accent: 'var(--accent-synth)', group: 'engines' },
    { id: 'effects', label: 'Effects & EQ', accent: 'var(--accent-effects)', group: 'engines' },
    { id: 'librarian', label: 'Patch Librarian', accent: 'var(--accent-librarian)', group: 'tools' },
    { id: 'system', label: 'System & MIDI', accent: 'var(--accent-system)', group: 'tools' },
  ];

  const pianoOn = $derived(pianoStore.getNumber('piano.enable') === 1);
  const synthOn = $derived(pianoStore.getNumber('synth.enable') === 1);
  const splitMode = $derived(pianoStore.getNumber('global.kbdSplit'));
  const activeFxCount = $derived(
    [
      'fx1.enable',
      'fx2.enable',
      'delay.enable',
      'eq.enable',
      'amp.enable',
      'reverb.enable',
    ].filter((id) => pianoStore.getNumber(id) === 1).length,
  );
</script>

<nav class="rail" aria-label="Nord Grand sections">
  <div class="rail-section">
    <div class="rail-heading">Sound & Stage</div>
    {#each NAV_ITEMS.filter((n) => n.group === 'engines') as item (item.id)}
      {@const active = uiStore.activeView === item.id}
      <button
        type="button"
        class="rail-item"
        class:active
        style="--item-accent: {item.accent};"
        onclick={() => uiStore.navigate(item.id)}
      >
        <span class="swatch"></span>
        <span class="lbl">{item.label}</span>
        {#if item.id === 'program' && splitMode > 0}
          <span class="chip split">SPLIT</span>
        {:else if item.id === 'piano'}
          <span class="state-led" class:on={pianoOn} title={pianoOn ? 'Piano Active' : 'Piano Off'}></span>
        {:else if item.id === 'synth'}
          <span class="state-led synth" class:on={synthOn} title={synthOn ? 'Sample Synth Active' : 'Sample Synth Off'}></span>
        {:else if item.id === 'effects' && activeFxCount > 0}
          <span class="chip fx mono">{activeFxCount}</span>
        {/if}
      </button>
    {/each}
  </div>

  <div class="rail-divider"></div>

  <div class="rail-section">
    <div class="rail-heading">Studio Tools</div>
    {#each NAV_ITEMS.filter((n) => n.group === 'tools') as item (item.id)}
      {@const active = uiStore.activeView === item.id}
      <button
        type="button"
        class="rail-item"
        class:active
        style="--item-accent: {item.accent};"
        onclick={() => uiStore.navigate(item.id)}
      >
        <span class="swatch"></span>
        <span class="lbl">{item.label}</span>
      </button>
    {/each}
  </div>

  <div class="rail-spacer"></div>

  <div class="nord-badge-card">
    <div class="nord-stripe"></div>
    <div class="nord-badge-body">
      <div class="nb-title">NORD GRAND</div>
      <div class="nb-sub mono">OS v1.6x · 88 Kawai RH</div>
      <div class="nb-sub mono">2 GB PNO · 512 MB SMP</div>
    </div>
  </div>
</nav>

<style>
  .rail {
    width: var(--rail-w);
    background: var(--bg-rail);
    border-right: 1px solid var(--border-subtle);
    padding: 12px 8px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    flex-shrink: 0;
    overflow-y: auto;
  }

  .rail-section {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .rail-heading {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--text-muted);
    padding: 4px 10px;
  }

  .rail-divider {
    height: 1px;
    background: var(--border-subtle);
    margin: 4px 8px;
  }

  .rail-spacer {
    flex: 1;
  }

  .rail-item {
    display: flex;
    align-items: center;
    gap: 9px;
    height: 35px;
    padding: 0 10px;
    border-radius: var(--radius-md);
    border: 1px solid transparent;
    background: transparent;
    color: var(--text-secondary);
    text-align: left;
    font-size: 12.5px;
    font-weight: 500;
    transition: background 0.12s ease, color 0.12s ease;
  }

  .rail-item:hover {
    background: var(--bg-elevated);
    color: var(--text-primary);
  }

  .rail-item.active {
    background: color-mix(in srgb, var(--item-accent) 16%, var(--bg-surface));
    border-color: color-mix(in srgb, var(--item-accent) 45%, transparent);
    color: var(--text-primary);
    font-weight: 600;
  }

  .swatch {
    width: 7px;
    height: 7px;
    border-radius: 2px;
    background: var(--item-accent);
    flex-shrink: 0;
  }

  .lbl {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .state-led {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #333a4a;
  }

  .state-led.on {
    background: var(--accent-piano);
    box-shadow: 0 0 6px var(--accent-piano);
  }

  .state-led.synth.on {
    background: var(--accent-synth);
    box-shadow: 0 0 6px var(--accent-synth);
  }

  .chip {
    font-size: 9px;
    font-weight: 700;
    padding: 1px 5px;
    border-radius: 4px;
  }

  .chip.split {
    background: rgba(16, 185, 129, 0.2);
    color: #34d399;
  }

  .chip.fx {
    background: rgba(168, 85, 247, 0.22);
    color: #c084fc;
  }

  .nord-badge-card {
    margin: 4px 4px 2px;
    background: var(--bg-surface);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    overflow: hidden;
  }

  .nord-stripe {
    height: 3px;
    background: linear-gradient(90deg, #b91c1c, #ef4444, #b91c1c);
  }

  .nord-badge-body {
    padding: 8px 10px;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .nb-title {
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 0.14em;
    color: var(--text-primary);
  }

  .nb-sub {
    font-size: 9.5px;
    color: var(--text-muted);
  }
</style>
