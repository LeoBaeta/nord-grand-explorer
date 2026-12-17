<script lang="ts">
  import { pianoStore, syncCoordinator, uiStore } from '../../state/app.svelte';

  const pianoOn = $derived(pianoStore.getNumber('piano.enable') === 1);
  const synthOn = $derived(pianoStore.getNumber('synth.enable') === 1);

  interface FxBlockSpec {
    id: string;
    label: string;
    enableId: string;
    sourceId?: string;
    typeId?: string;
    x: number;
  }

  const BLOCKS: readonly FxBlockSpec[] = [
    { id: 'fx1', label: 'FX 1', enableId: 'fx1.enable', sourceId: 'fx1.source', typeId: 'fx1.type', x: 148 },
    { id: 'fx2', label: 'FX 2', enableId: 'fx2.enable', sourceId: 'fx2.source', typeId: 'fx2.type', x: 256 },
    { id: 'delay', label: 'DELAY', enableId: 'delay.enable', sourceId: 'delay.source', x: 364 },
    { id: 'eq', label: '3-BD EQ', enableId: 'eq.enable', sourceId: 'eq.source', x: 472 },
    { id: 'amp', label: 'AMP/CMP', enableId: 'amp.enable', sourceId: 'amp.source', typeId: 'amp.type', x: 580 },
    { id: 'reverb', label: 'REVERB', enableId: 'reverb.enable', typeId: 'reverb.type', x: 696 },
  ];

  function toggleEnable(id: string) {
    const cur = pianoStore.getNumber(id);
    syncCoordinator.setParam(id, cur ? 0 : 1);
  }

  function flipSource(id: string, e: MouseEvent) {
    e.stopPropagation();
    const cur = pianoStore.getNumber(id);
    syncCoordinator.setParam(id, cur === 0 ? 1 : 0);
  }

  function blockSubLabel(b: FxBlockSpec): string {
    if (b.typeId) {
      const def = pianoStore.registry.get(b.typeId);
      if (def) return pianoStore.registry.formatValue(def, pianoStore.getNumber(b.typeId));
    }
    if (b.id === 'delay') {
      return pianoStore.registry.formatValue(
        pianoStore.registry.require('delay.dryWet'),
        pianoStore.getNumber('delay.dryWet'),
      );
    }
    if (b.id === 'eq') return 'B / M / T';
    return '';
  }
</script>

<div class="chain-wrap">
  <div class="chain-hint">
    Click any effect block to toggle On/Off · Click <strong>PNO / SYNT</strong> badge to reroute source in real time
  </div>

  <svg viewBox="0 0 820 116" class="chain-svg" role="img" aria-label="Nord Grand audio signal routing">
    <!-- Engine buses -->
    <line
      x1="112"
      y1="34"
      x2="696"
      y2="34"
      class="bus-line piano-bus"
      class:dim={!pianoOn}
    />
    <line
      x1="112"
      y1="82"
      x2="696"
      y2="82"
      class="bus-line synth-bus"
      class:dim={!synthOn}
    />
    <!-- Merge into Global Reverb -->
    <path d="M 676 34 C 688 34, 686 58, 696 58" class="bus-line piano-bus" class:dim={!pianoOn} fill="none" />
    <path d="M 676 82 C 688 82, 686 58, 696 58" class="bus-line synth-bus" class:dim={!synthOn} fill="none" />
    <line x1="786" y1="58" x2="812" y2="58" class="bus-line master-bus" />

    <!-- Piano Source Node -->
    <g
      class="node clickable"
      class:active={pianoOn}
      onclick={() => uiStore.navigate('piano')}
      role="button"
      tabindex="0"
      onkeydown={(e) => e.key === 'Enter' && uiStore.navigate('piano')}
    >
      <rect x="8" y="14" width="104" height="40" rx="7" class="node-box piano" />
      <text x="60" y="31" text-anchor="middle" class="node-title">PIANO</text>
      <text x="60" y="45" text-anchor="middle" class="node-sub">
        {pianoOn ? pianoStore.activePianoSize : 'BYPASS'}
      </text>
    </g>

    <!-- Sample Synth Source Node -->
    <g
      class="node clickable"
      class:active={synthOn}
      onclick={() => uiStore.navigate('synth')}
      role="button"
      tabindex="0"
      onkeydown={(e) => e.key === 'Enter' && uiStore.navigate('synth')}
    >
      <rect x="8" y="62" width="104" height="40" rx="7" class="node-box synth" />
      <text x="60" y="79" text-anchor="middle" class="node-title">SAMPLE</text>
      <text x="60" y="93" text-anchor="middle" class="node-sub">
        {synthOn ? `#${pianoStore.getNumber('sel.sampleNumber')}` : 'BYPASS'}
      </text>
    </g>

    <!-- Effect Blocks -->
    {#each BLOCKS as b (b.id)}
      {@const on = pianoStore.getNumber(b.enableId) === 1}
      {@const src = b.sourceId ? pianoStore.getNumber(b.sourceId) : 2}
      {@const yPos = b.id === 'reverb' ? 28 : src === 0 ? 12 : 52}
      <g
        class="node clickable"
        class:active={on}
        onclick={() => toggleEnable(b.enableId)}
        role="button"
        tabindex="0"
        onkeydown={(e) => e.key === 'Enter' && toggleEnable(b.enableId)}
      >
        <rect
          x={b.x}
          y={yPos}
          width="90"
          height={b.id === 'reverb' ? 60 : 52}
          rx="7"
          class="node-box fx"
          class:on
          class:src-piano={on && src === 0}
          class:src-synth={on && src === 1}
          class:src-global={on && src === 2}
        />
        <circle
          cx={b.x + 12}
          cy={yPos + 13}
          r="3.2"
          fill={on ? (src === 0 ? '#f59e0b' : src === 1 ? '#38bdf8' : '#a855f7') : '#384054'}
        />
        <text x={b.x + 50} y={yPos + 16} text-anchor="middle" class="node-title">{b.label}</text>
        <text x={b.x + 45} y={yPos + 31} text-anchor="middle" class="node-sub">
          {blockSubLabel(b)}
        </text>

        {#if b.sourceId}
          <!-- Clickable Source Pill -->
          <g
            class="src-pill"
            onclick={(e) => flipSource(b.sourceId!, e)}
            role="button"
            tabindex="0"
            onkeydown={(e) => e.key === 'Enter' && syncCoordinator.setParam(b.sourceId!, src === 0 ? 1 : 0)}
          >
            <rect
              x={b.x + 14}
              y={yPos + 36}
              width="62"
              height="13"
              rx="3"
              fill={src === 0 ? 'rgba(245, 158, 11, 0.25)' : 'rgba(56, 189, 248, 0.25)'}
            />
            <text
              x={b.x + 45}
              y={yPos + 45.5}
              text-anchor="middle"
              class="pill-txt"
              fill={src === 0 ? '#fbbf24' : '#7dd3fc'}
            >
              {src === 0 ? 'PIANO ⇄' : 'SYNTH ⇄'}
            </text>
          </g>
        {:else}
          <rect x={b.x + 14} y={yPos + 41} width="62" height="13" rx="3" fill="rgba(168, 85, 247, 0.24)" />
          <text x={b.x + 45} y={yPos + 50.5} text-anchor="middle" class="pill-txt" fill="#d8b4fe">
            GLOBAL
          </text>
        {/if}
      </g>
    {/each}
  </svg>
</div>

<style>
  .chain-wrap {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .chain-hint {
    font-size: 11px;
    color: var(--text-muted);
  }

  .chain-hint strong {
    color: var(--text-secondary);
  }

  .chain-svg {
    width: 100%;
    height: auto;
    display: block;
    background: var(--bg-canvas);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
  }

  .bus-line {
    stroke-width: 2.2;
  }

  .piano-bus {
    stroke: rgba(245, 158, 11, 0.55);
  }

  .synth-bus {
    stroke: rgba(56, 189, 248, 0.55);
  }

  .master-bus {
    stroke: rgba(168, 85, 247, 0.7);
  }

  .bus-line.dim {
    opacity: 0.22;
    stroke-dasharray: 4 4;
  }

  .clickable {
    cursor: pointer;
  }

  .node-box {
    fill: var(--bg-elevated);
    stroke: var(--border-default);
    stroke-width: 1.3;
    transition: all 0.14s ease;
  }

  .node-box.piano {
    stroke: rgba(245, 158, 11, 0.6);
  }

  .node-box.synth {
    stroke: rgba(56, 189, 248, 0.6);
  }

  .node:not(.active) .node-box {
    opacity: 0.5;
  }

  .node-box.fx.src-piano {
    stroke: #f59e0b;
    fill: color-mix(in srgb, #f59e0b 10%, var(--bg-elevated));
  }

  .node-box.fx.src-synth {
    stroke: #38bdf8;
    fill: color-mix(in srgb, #38bdf8 10%, var(--bg-elevated));
  }

  .node-box.fx.src-global {
    stroke: #a855f7;
    fill: color-mix(in srgb, #a855f7 12%, var(--bg-elevated));
  }

  .node:hover .node-box {
    stroke-width: 1.8;
  }

  .node-title {
    font-size: 10px;
    font-weight: 700;
    fill: var(--text-primary);
    letter-spacing: 0.06em;
  }

  .node-sub {
    font-size: 9.5px;
    fill: var(--text-secondary);
    font-family: var(--font-mono);
  }

  .pill-txt {
    font-size: 8px;
    font-weight: 700;
    letter-spacing: 0.06em;
    font-family: var(--font-mono);
  }
</style>
