<script lang="ts">
  import { sampleNumberToMidi } from '../../protocol/midi-codec';
  import {
    formatLevel,
    formatSampleAttack,
    formatSampleDecayRelease,
    SAMPLE_CATALOG,
    SAMPLE_CATEGORIES,
  } from '../../schema';
  import { historyStore, pianoStore, syncCoordinator, uiStore } from '../../state/app.svelte';
  import DeepDiveCard from '../controls/DeepDiveCard.svelte';
  import LedButton from '../controls/LedButton.svelte';
  import RotaryKnob from '../controls/RotaryKnob.svelte';
  import SegmentedToggle from '../controls/SegmentedToggle.svelte';
  import SampleEnvelopeCanvas from '../visualizers/SampleEnvelopeCanvas.svelte';

  const diffs = $derived(historyStore.diffIdsAgainstOtherSlot(pianoStore.values));
  const synthOn = $derived(pianoStore.getNumber('synth.enable') === 1);
  const sampleNum = $derived(pianoStore.getNumber('sel.sampleNumber'));
  const sampleMidi = $derived(sampleNumberToMidi(sampleNum));

  let selectedCat = $state<string>('All');
  let search = $state('');
  let showRename = $state(false);
  let renameDraft = $state('');

  const filteredSamples = $derived.by(() => {
    const q = search.trim().toLowerCase();
    return SAMPLE_CATALOG.filter((s) => {
      if (selectedCat !== 'All' && s.category !== selectedCat) return false;
      const custom = pianoStore.customNames.samples[String(s.number)] ?? s.name;
      if (!q) return true;
      return (
        custom.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        String(s.number).includes(q)
      );
    });
  });

  const SHAPING_RECIPES = [
    {
      name: 'Slow Warm Pad',
      desc: 'Gradual bloom with lush release tail and velocity filter sweep',
      attack: 58,
      decayRelease: 102,
      ampDyn: 1,
      filterDyn: 1,
    },
    {
      name: 'Orchestral Strings',
      desc: 'Natural bowed entrance with full expressive velocity control',
      attack: 34,
      decayRelease: 84,
      ampDyn: 1,
      filterDyn: 1,
    },
    {
      name: 'Plucked Acoustic / Bass',
      desc: 'Instant transient with natural percussive decay (left of 12 o’clock)',
      attack: 0,
      decayRelease: 48,
      ampDyn: 1,
      filterDyn: 1,
    },
    {
      name: 'Vintage Organ Sustain',
      desc: 'Zero attack, locked 12 o’clock sustain hold, fixed full velocity',
      attack: 0,
      decayRelease: 64,
      ampDyn: 0,
      filterDyn: 0,
    },
  ] as const;

  function applyRecipe(r: (typeof SHAPING_RECIPES)[number]) {
    syncCoordinator.beginGesture(`Apply ${r.name}`);
    syncCoordinator.setParam('synth.attack', r.attack);
    syncCoordinator.setParam('synth.decayRelease', r.decayRelease);
    syncCoordinator.setParam('synth.ampDyn', r.ampDyn);
    syncCoordinator.setParam('synth.filterDyn', r.filterDyn);
    syncCoordinator.endGesture();
  }
</script>

<div class="view-root" style="--accent: var(--accent-synth);">
  <div class="view-head">
    <div>
      <span class="layer-badge">Layer 1 · Sample Synth</span>
      <h2 class="view-title">
        <span class="num-pill mono">#{String(sampleNum).padStart(3, '0')}</span>
        {pianoStore.activeSampleName}
      </h2>
    </div>
    <div class="head-actions">
      <LedButton
        label={synthOn ? 'Sample Synth ON' : 'Sample Synth OFF'}
        active={synthOn}
        highlighted={uiStore.highlightedParamId === 'synth.enable'}
        onclick={() => syncCoordinator.setParam('synth.enable', synthOn ? 0 : 1)}
      />
      <button
        type="button"
        class="btn btn-sm"
        onclick={() => syncCoordinator.randomizeSections(['synth'], 'Randomize Sample Synth')}
      >
        Randomize Envelope
      </button>
    </div>
  </div>

  <!-- Envelope & Dynamics Shaping Surface -->
  <div class="top-grid">
    <div class="studio-card">
      <div class="studio-card-header">
        <span class="studio-card-title">Amplitude Envelope (Drag Handles Directly)</span>
        <span class="cc-tag">CC 68 / 69</span>
      </div>

      <SampleEnvelopeCanvas
        attack={pianoStore.getNumber('synth.attack')}
        decayRelease={pianoStore.getNumber('synth.decayRelease')}
        onchangeAttack={(v) => syncCoordinator.setParam('synth.attack', v)}
        onchangeDecayRelease={(v) => syncCoordinator.setParam('synth.decayRelease', v)}
        ongesturestart={() => syncCoordinator.beginGesture('Sample Envelope')}
        ongestureend={() => syncCoordinator.endGesture()}
      />

      <div class="knob-row">
        <RotaryKnob
          label="Attack"
          size="md"
          value={pianoStore.getNumber('synth.attack')}
          min={0}
          max={127}
          defaultValue={18}
          displayValue={formatSampleAttack(pianoStore.getNumber('synth.attack'))}
          diffed={diffs.has('synth.attack')}
          locked={syncCoordinator.lockedParams.has('synth.attack')}
          highlighted={uiStore.highlightedParamId === 'synth.attack'}
          disabled={!synthOn}
          onchange={(v) => syncCoordinator.setParam('synth.attack', v)}
          ongesturestart={() => syncCoordinator.beginGesture('Attack')}
          ongestureend={() => syncCoordinator.endGesture()}
          ontogglelock={() => syncCoordinator.toggleLock('synth.attack')}
        />
        <RotaryKnob
          label="Decay / Rel"
          size="md"
          value={pianoStore.getNumber('synth.decayRelease')}
          min={0}
          max={127}
          defaultValue={64}
          bipolar
          displayValue={formatSampleDecayRelease(pianoStore.getNumber('synth.decayRelease'))}
          diffed={diffs.has('synth.decayRelease')}
          locked={syncCoordinator.lockedParams.has('synth.decayRelease')}
          highlighted={uiStore.highlightedParamId === 'synth.decayRelease'}
          disabled={!synthOn}
          onchange={(v) => syncCoordinator.setParam('synth.decayRelease', v)}
          ongesturestart={() => syncCoordinator.beginGesture('Decay/Release')}
          ongestureend={() => syncCoordinator.endGesture()}
          ontogglelock={() => syncCoordinator.toggleLock('synth.decayRelease')}
        />
        <RotaryKnob
          label="Level"
          size="lg"
          value={pianoStore.getNumber('synth.level')}
          min={0}
          max={127}
          defaultValue={82}
          displayValue={formatLevel(pianoStore.getNumber('synth.level'))}
          diffed={diffs.has('synth.level')}
          highlighted={uiStore.highlightedParamId === 'synth.level'}
          disabled={!synthOn}
          onchange={(v) => syncCoordinator.setParam('synth.level', v)}
          ongesturestart={() => syncCoordinator.beginGesture('Synth Level')}
          ongestureend={() => syncCoordinator.endGesture()}
        />
      </div>
    </div>

    <!-- Dynamics, Octave & Pedals -->
    <div class="studio-card dyn-card">
      <div class="studio-card-header">
        <span class="studio-card-title">Velocity Dynamics & Performance</span>
        <span class="cc-tag">CC 44–46 / 72–73</span>
      </div>

      <div class="dyn-group">
        <div class="dyn-item">
          <LedButton
            label="Amp Velocity Dynamics (CC 72)"
            active={pianoStore.getNumber('synth.ampDyn') === 1}
            disabled={!synthOn}
            highlighted={uiStore.highlightedParamId === 'synth.ampDyn'}
            onclick={() =>
              syncCoordinator.setParam(
                'synth.ampDyn',
                pianoStore.getNumber('synth.ampDyn') ? 0 : 1,
              )}
          />
          <span class="dyn-desc">When off, sample plays at fixed full velocity (classic organ/Mellotron).</span>
        </div>

        <div class="dyn-item">
          <LedButton
            label="Filter Velocity Dynamics (CC 73)"
            active={pianoStore.getNumber('synth.filterDyn') === 1}
            disabled={!synthOn}
            highlighted={uiStore.highlightedParamId === 'synth.filterDyn'}
            onclick={() =>
              syncCoordinator.setParam(
                'synth.filterDyn',
                pianoStore.getNumber('synth.filterDyn') ? 0 : 1,
              )}
          />
          <span class="dyn-desc">Applies velocity-sensitive low-pass filter (warm soft touch → bright hard touch).</span>
        </div>
      </div>

      <div class="perf-divider"></div>

      <SegmentedToggle
        label="Octave Shift (CC 44)"
        options={['-1 Oct', '0', '+1 Oct']}
        value={pianoStore.getNumber('synth.octave')}
        disabled={!synthOn}
        highlighted={uiStore.highlightedParamId === 'synth.octave'}
        onchange={(v) => syncCoordinator.setParam('synth.octave', v)}
      />

      <div class="ped-row">
        <LedButton
          label="Sustain Pedal (CC 45)"
          active={pianoStore.getNumber('synth.sustainPed') === 1}
          disabled={!synthOn}
          highlighted={uiStore.highlightedParamId === 'synth.sustainPed'}
          onclick={() =>
            syncCoordinator.setParam(
              'synth.sustainPed',
              pianoStore.getNumber('synth.sustainPed') ? 0 : 1,
            )}
        />
        <LedButton
          label="Volume Pedal (CC 46)"
          active={pianoStore.getNumber('synth.volPed') === 1}
          disabled={!synthOn}
          highlighted={uiStore.highlightedParamId === 'synth.volPed'}
          onclick={() =>
            syncCoordinator.setParam(
              'synth.volPed',
              pianoStore.getNumber('synth.volPed') ? 0 : 1,
            )}
        />
      </div>
    </div>
  </div>

  <!-- Nord Sample Library 3.0 Browser -->
  <div class="studio-card">
    <div class="studio-card-header">
      <span class="studio-card-title">Nord Sample Library 3.0 Browser (512 MB Partition)</span>
      <div class="head-right">
        <span class="cc-tag">MSB 4 · LSB {sampleMidi.lsb} · PC {sampleMidi.pc}</span>
        <button
          type="button"
          class="btn btn-sm"
          onclick={() => {
            renameDraft = pianoStore.activeSampleName;
            showRename = true;
          }}
        >
          Rename #{sampleNum}
        </button>
      </div>
    </div>

    <div class="cat-strip">
      {#each SAMPLE_CATEGORIES as cat (cat)}
        <button
          type="button"
          class="cat-pill"
          class:active={selectedCat === cat}
          onclick={() => (selectedCat = cat)}
        >
          {cat}
        </button>
      {/each}
    </div>

    <div class="browser-toolbar">
      <input
        type="text"
        class="search-box"
        placeholder="Search samples (e.g. Mellotron, Strings, Velvet, Bass, #158)…"
        bind:value={search}
      />
      <div class="slot-jumper mono">
        <span>Jump #</span>
        <input
          type="number"
          min="1"
          max="400"
          value={sampleNum}
          onchange={(e) => {
            const v = Math.max(1, Math.min(400, Number((e.currentTarget as HTMLInputElement).value) || 1));
            syncCoordinator.selectSample(v);
          }}
        />
      </div>
    </div>

    {#if showRename}
      <div class="rename-bar">
        <input
          type="text"
          bind:value={renameDraft}
          placeholder="Custom sample name stored at slot #{sampleNum}…"
          onkeydown={(e) => {
            if (e.key === 'Enter') {
              pianoStore.setCustomSampleName(sampleNum, renameDraft);
              showRename = false;
            }
          }}
        />
        <button
          type="button"
          class="btn btn-sm btn-accent"
          onclick={() => {
            pianoStore.setCustomSampleName(sampleNum, renameDraft);
            showRename = false;
          }}
        >
          Save
        </button>
        <button type="button" class="btn btn-sm" onclick={() => (showRename = false)}>Cancel</button>
      </div>
    {/if}

    <div class="sample-grid">
      {#each filteredSamples as s (s.number)}
        {@const label = pianoStore.customNames.samples[String(s.number)] ?? s.name}
        <button
          type="button"
          class="sample-card"
          class:selected={sampleNum === s.number}
          onclick={() => {
            if (!synthOn) syncCoordinator.setParam('synth.enable', 1);
            syncCoordinator.selectSample(s.number, true);
          }}
        >
          <div class="sample-top">
            <span class="sample-num mono">#{String(s.number).padStart(3, '0')}</span>
            <span class="sample-name">{label}</span>
            <span class="sample-cat">{s.category}</span>
          </div>
          <p class="sample-char">{s.character}</p>
        </button>
      {:else}
        <div class="empty">No matching samples in catalog — use Jump # above for any custom slot 1–400.</div>
      {/each}
    </div>
  </div>

  <!-- Layer 2 · Deep Dive: Envelope Shaping Recipes -->
  <DeepDiveCard
    title="Sample Shaping Recipes & Layering Guide"
    subtitle="One-click Attack / Decay-Release / Velocity presets for common stage roles"
    open={uiStore.isDeepDiveOpen('synth')}
    ontoggle={() => uiStore.toggleDeepDive('synth')}
  >
    <div class="recipe-grid">
      {#each SHAPING_RECIPES as r (r.name)}
        <button type="button" class="recipe-card" onclick={() => applyRecipe(r)}>
          <div class="recipe-name">{r.name}</div>
          <p class="recipe-desc">{r.desc}</p>
          <span class="recipe-meta mono">
            ATK {formatSampleAttack(r.attack)} · {formatSampleDecayRelease(r.decayRelease)}
          </span>
        </button>
      {/each}
    </div>
  </DeepDiveCard>
</div>

<style>
  .view-root {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .view-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
  }

  .view-title {
    margin: 4px 0 0;
    font-size: 20px;
    font-weight: 700;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .num-pill {
    font-size: 12px;
    padding: 2px 7px;
    border-radius: 4px;
    background: rgba(56, 189, 248, 0.18);
    color: var(--accent-synth);
  }

  .head-actions,
  .head-right {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .top-grid {
    display: grid;
    grid-template-columns: 1.25fr 1fr;
    gap: 16px;
  }

  @media (max-width: 900px) {
    .top-grid {
      grid-template-columns: 1fr;
    }
  }

  .knob-row {
    display: flex;
    align-items: center;
    justify-content: space-around;
    gap: 12px;
    margin-top: 12px;
    padding-top: 10px;
    border-top: 1px solid var(--border-subtle);
  }

  .dyn-card {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .dyn-group {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .dyn-item {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }

  .dyn-desc {
    font-size: 11px;
    color: var(--text-muted);
  }

  .perf-divider {
    height: 1px;
    background: var(--border-subtle);
  }

  .ped-row {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }

  .cat-strip {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    margin-bottom: 10px;
  }

  .cat-pill {
    height: 24px;
    padding: 0 9px;
    border-radius: 999px;
    border: 1px solid var(--border-default);
    background: var(--bg-canvas);
    color: var(--text-secondary);
    font-size: 11px;
    font-weight: 500;
  }

  .cat-pill.active {
    background: color-mix(in srgb, var(--accent-synth) 24%, var(--bg-elevated));
    border-color: var(--accent-synth);
    color: var(--text-primary);
    font-weight: 600;
  }

  .browser-toolbar {
    display: flex;
    gap: 10px;
    margin-bottom: 12px;
    align-items: center;
  }

  .search-box {
    flex: 1;
    height: 30px;
    padding: 0 10px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-default);
    background: var(--bg-canvas);
    color: var(--text-primary);
    outline: none;
  }

  .slot-jumper {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    color: var(--text-secondary);
  }

  .slot-jumper input {
    width: 64px;
    height: 30px;
    padding: 0 8px;
    border-radius: 4px;
    border: 1px solid var(--border-default);
    background: var(--bg-canvas);
  }

  .rename-bar {
    display: flex;
    gap: 8px;
    margin-bottom: 12px;
  }

  .rename-bar input {
    flex: 1;
    height: 28px;
    padding: 0 10px;
    border-radius: 4px;
    border: 1px solid var(--accent-synth);
    background: var(--bg-canvas);
  }

  .sample-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
    gap: 8px;
    max-height: 320px;
    overflow-y: auto;
    padding-right: 4px;
  }

  .sample-card {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 9px 11px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border-subtle);
    background: var(--bg-canvas);
    text-align: left;
    transition: all 0.12s ease;
  }

  .sample-card:hover {
    border-color: var(--border-strong);
    background: var(--bg-elevated);
  }

  .sample-card.selected {
    border-color: var(--accent-synth);
    background: color-mix(in srgb, var(--accent-synth) 14%, var(--bg-elevated));
  }

  .sample-top {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .sample-num {
    font-size: 10px;
    color: var(--accent-synth);
    font-weight: 700;
  }

  .sample-name {
    flex: 1;
    font-size: 12px;
    font-weight: 600;
    color: var(--text-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .sample-cat {
    font-size: 9.5px;
    padding: 1px 5px;
    border-radius: 3px;
    background: var(--bg-elevated);
    color: var(--text-muted);
  }

  .sample-char {
    margin: 0;
    font-size: 11px;
    color: var(--text-secondary);
    line-height: 1.3;
  }

  .recipe-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
    gap: 10px;
  }

  .recipe-card {
    display: flex;
    flex-direction: column;
    gap: 5px;
    padding: 10px 12px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border-subtle);
    background: var(--bg-canvas);
    text-align: left;
  }

  .recipe-card:hover {
    border-color: var(--accent-synth);
    background: var(--bg-elevated);
  }

  .recipe-name {
    font-size: 12.5px;
    font-weight: 700;
    color: var(--text-primary);
  }

  .recipe-desc {
    margin: 0;
    font-size: 11px;
    color: var(--text-secondary);
  }

  .recipe-meta {
    font-size: 10px;
    color: var(--accent-synth);
  }

  .empty {
    grid-column: 1 / -1;
    padding: 18px;
    text-align: center;
    color: var(--text-muted);
  }
</style>
