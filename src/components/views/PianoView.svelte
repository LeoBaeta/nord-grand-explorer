<script lang="ts">
  import { PIANO_TYPE_NAMES } from '../../protocol/midi-codec';
  import {
    findPianoModel,
    formatLevel,
    formatPercent,
    getTimbreLabelsForPianoType,
    pianosByType,
  } from '../../schema';
  import { historyStore, pianoStore, syncCoordinator, uiStore } from '../../state/app.svelte';
  import DeepDiveCard from '../controls/DeepDiveCard.svelte';
  import LedButton from '../controls/LedButton.svelte';
  import RotaryKnob from '../controls/RotaryKnob.svelte';
  import SegmentedToggle from '../controls/SegmentedToggle.svelte';
  import VelocityCurveCanvas from '../visualizers/VelocityCurveCanvas.svelte';

  const diffs = $derived(historyStore.diffIdsAgainstOtherSlot(pianoStore.values));
  const pianoOn = $derived(pianoStore.getNumber('piano.enable') === 1);
  const typeIndex = $derived(pianoStore.getNumber('sel.pianoType'));
  const modelPc = $derived(pianoStore.getNumber('sel.pianoModel'));
  const modelsForType = $derived(pianosByType(typeIndex));
  const activeModel = $derived(findPianoModel(typeIndex, modelPc));

  const timbreLabels = $derived(
    getTimbreLabelsForPianoType(typeIndex, activeModel?.isClavinet),
  );
  const currentTimbre = $derived(
    Math.min(timbreLabels.length - 1, pianoStore.getNumber('piano.timbre')),
  );

  let customRename = $state('');
  let showRename = $state(false);

  function openRename() {
    customRename = pianoStore.activePianoName;
    showRename = true;
  }

  function saveRename() {
    pianoStore.setCustomPianoName(typeIndex, modelPc, customRename);
    showRename = false;
  }
</script>

<div class="view-root" style="--accent: var(--accent-piano);">
  <div class="view-head">
    <div>
      <span class="layer-badge">Layer 1 · Piano Engine</span>
      <h2 class="view-title">
        {pianoStore.activePianoName}
        <span class="size-badge mono">{pianoStore.activePianoSize}</span>
      </h2>
    </div>
    <div class="head-actions">
      <LedButton
        label={pianoOn ? 'Piano ON' : 'Piano OFF'}
        active={pianoOn}
        highlighted={uiStore.highlightedParamId === 'piano.enable'}
        onclick={() => syncCoordinator.setParam('piano.enable', pianoOn ? 0 : 1)}
      />
      <button
        type="button"
        class="btn btn-sm"
        onclick={() => syncCoordinator.randomizeSections(['piano'], 'Randomize Piano')}
      >
        Randomize Tone
      </button>
    </div>
  </div>

  <!-- Piano Type & Library Selector -->
  <div class="studio-card">
    <div class="studio-card-header">
      <span class="studio-card-title">Nord Piano Library · Type & Model Select</span>
      <div class="head-right">
        <span class="cc-tag">MSB 3 · LSB {typeIndex} · PC {modelPc}</span>
        <button type="button" class="btn btn-sm" onclick={openRename}>Rename Slot</button>
      </div>
    </div>

    <div class="type-row">
      <SegmentedToggle
        options={PIANO_TYPE_NAMES}
        value={typeIndex}
        onchange={(t) => syncCoordinator.selectPiano(t, 0)}
      />
      <div class="slot-jumper mono">
        <span>Slot #</span>
        <input
          type="number"
          min="1"
          max="32"
          value={modelPc + 1}
          onchange={(e) => {
            const v = Math.max(1, Math.min(32, Number((e.currentTarget as HTMLInputElement).value) || 1));
            syncCoordinator.selectPiano(typeIndex, v - 1);
          }}
        />
      </div>
    </div>

    {#if showRename}
      <div class="rename-bar">
        <input
          type="text"
          bind:value={customRename}
          placeholder="Custom piano name installed in this slot via Nord Sound Manager…"
          onkeydown={(e) => e.key === 'Enter' && saveRename()}
        />
        <button type="button" class="btn btn-sm btn-accent" onclick={saveRename}>Save Label</button>
        <button type="button" class="btn btn-sm" onclick={() => (showRename = false)}>Cancel</button>
      </div>
    {/if}

    <div class="model-grid">
      {#each modelsForType as m (m.pc)}
        {@const custom = pianoStore.customNames.pianos[`${m.typeIndex}:${m.pc}`]}
        <button
          type="button"
          class="model-card"
          class:selected={modelPc === m.pc}
          onclick={() => syncCoordinator.selectPiano(m.typeIndex, m.pc)}
        >
          <div class="model-top">
            <span class="model-idx mono">#{m.pc + 1}</span>
            <span class="model-name">{custom ?? m.name}</span>
            <span class="model-size mono">{m.size}</span>
          </div>
          <p class="model-char">{m.character}</p>
          <div class="model-caps mono">
            {#if m.supportsStringRes}<span class="cap">String Res</span>{/if}
            {#if m.supportsSoftRelease}<span class="cap">Soft Rel</span>{/if}
            {#if m.supportsDyno}<span class="cap dyno">v6 Dyno</span>{/if}
            {#if m.isClavinet}<span class="cap dyno">Clav EQ</span>{/if}
          </div>
        </button>
      {/each}
    </div>
  </div>

  <!-- Tone, Acoustics & Touch Controls -->
  <div class="controls-grid">
    <div class="studio-card">
      <div class="studio-card-header">
        <span class="studio-card-title">
          {typeIndex === 2
            ? 'Electric Piano Timbre & Dyno Preamp'
            : typeIndex === 3 && activeModel?.isClavinet
              ? 'Clavinet D6 Rocker EQ Switches'
              : 'Acoustic Piano Timbre'}
        </span>
        <span class="cc-tag">CC 40</span>
      </div>

      <SegmentedToggle
        options={timbreLabels}
        value={currentTimbre}
        disabled={!pianoOn}
        highlighted={uiStore.highlightedParamId === 'piano.timbre'}
        onchange={(v) => syncCoordinator.setParam('piano.timbre', v)}
      />

      <div class="sub-block">
        <div class="sub-header">
          <span class="studio-card-title">String Resonance, Soft Release & Pedal Noise</span>
          <span class="cc-tag">CC 52 / 53</span>
        </div>
        <div class="acoustics-row">
          <SegmentedToggle
            label="Piano Acoustics"
            options={['Off', 'String Res', 'Soft Rel', 'Str Res + Soft']}
            value={pianoStore.getNumber('piano.acoustics')}
            disabled={!pianoOn}
            highlighted={uiStore.highlightedParamId === 'piano.acoustics'}
            onchange={(v) => syncCoordinator.setParam('piano.acoustics', v)}
          />
          <LedButton
            label="Pedal Noise"
            active={pianoStore.getNumber('piano.pedalNoise') === 1}
            disabled={!pianoOn}
            highlighted={uiStore.highlightedParamId === 'piano.pedalNoise'}
            onclick={() =>
              syncCoordinator.setParam(
                'piano.pedalNoise',
                pianoStore.getNumber('piano.pedalNoise') ? 0 : 1,
              )}
          />
        </div>
      </div>

      <div class="level-row">
        <RotaryKnob
          label="Piano Level"
          size="lg"
          value={pianoStore.getNumber('piano.level')}
          min={0}
          max={127}
          defaultValue={110}
          displayValue={formatLevel(pianoStore.getNumber('piano.level'))}
          diffed={diffs.has('piano.level')}
          locked={syncCoordinator.lockedParams.has('piano.level')}
          highlighted={uiStore.highlightedParamId === 'piano.level'}
          disabled={!pianoOn}
          onchange={(v) => syncCoordinator.setParam('piano.level', v)}
          ongesturestart={() => syncCoordinator.beginGesture('Piano Level')}
          ongestureend={() => syncCoordinator.endGesture()}
          ontogglelock={() => syncCoordinator.toggleLock('piano.level')}
        />
        <div class="oct-ped-col">
          <SegmentedToggle
            label="Octave Shift (CC 35)"
            options={['-1 Oct', '0', '+1 Oct']}
            value={pianoStore.getNumber('piano.octave')}
            disabled={!pianoOn}
            highlighted={uiStore.highlightedParamId === 'piano.octave'}
            onchange={(v) => syncCoordinator.setParam('piano.octave', v)}
          />
          <div class="ped-btns">
            <LedButton
              label="Sustain Pedal (CC 49)"
              active={pianoStore.getNumber('piano.sustainPed') === 1}
              disabled={!pianoOn}
              highlighted={uiStore.highlightedParamId === 'piano.sustainPed'}
              onclick={() =>
                syncCoordinator.setParam(
                  'piano.sustainPed',
                  pianoStore.getNumber('piano.sustainPed') ? 0 : 1,
                )}
            />
            <LedButton
              label="Volume Pedal (CC 50)"
              active={pianoStore.getNumber('piano.volPed') === 1}
              disabled={!pianoOn}
              highlighted={uiStore.highlightedParamId === 'piano.volPed'}
              onclick={() =>
                syncCoordinator.setParam(
                  'piano.volPed',
                  pianoStore.getNumber('piano.volPed') ? 0 : 1,
                )}
            />
          </div>
        </div>
      </div>
    </div>

    <!-- KBD Touch Dynamic Curve Card -->
    <div class="studio-card touch-card">
      <div class="studio-card-header">
        <span class="studio-card-title">KBD Touch Velocity Curve</span>
        <span class="cc-tag">CC 51</span>
      </div>
      <VelocityCurveCanvas
        touchMode={pianoStore.getNumber('piano.kbdTouch')}
        onchange={(m) => syncCoordinator.setParam('piano.kbdTouch', m)}
      />
      <SegmentedToggle
        options={['Light', 'Normal', 'Heavy']}
        value={pianoStore.getNumber('piano.kbdTouch')}
        disabled={!pianoOn}
        highlighted={uiStore.highlightedParamId === 'piano.kbdTouch'}
        onchange={(v) => syncCoordinator.setParam('piano.kbdTouch', v)}
      />
      <p class="touch-note">
        {#if pianoStore.getNumber('piano.kbdTouch') === 0}
          <strong>Light:</strong> Reaches fortissimo with minimal effort — ideal for energetic pop & rock playing.
        {:else if pianoStore.getNumber('piano.kbdTouch') === 1}
          <strong>Normal:</strong> Balanced concert response across soft pianissimo and bold forte passages.
        {:else}
          <strong>Heavy:</strong> Simulates a heavier grand action for deep expressive dynamic control.
        {/if}
      </p>
    </div>
  </div>

  <!-- Layer 2 · Deep Dive: Nord Triple Pedal & Library Specs -->
  <DeepDiveCard
    title="Nord Triple Pedal Monitor, Piano Sizes & Clavinet D6 Reference"
    subtitle="Half-Pedaling CC 64 · Sostenuto CC 66 · Una Corda CC 67 · Expression CC 11"
    open={uiStore.isDeepDiveOpen('piano')}
    ontoggle={() => uiStore.toggleDeepDive('piano')}
  >
    <div class="deep-grid">
      <div class="deep-box">
        <div class="studio-card-header">
          <span class="studio-card-title">Nord Triple Pedal & Control Pedal (Live TX/RX)</span>
          <span class="cc-tag">CC 64 / 66 / 67 / 11</span>
        </div>
        <div class="pedal-knobs">
          <RotaryKnob
            label="Sustain / Half"
            value={pianoStore.getNumber('pedal.sustain')}
            min={0}
            max={127}
            defaultValue={0}
            displayValue={formatPercent(pianoStore.getNumber('pedal.sustain'))}
            highlighted={uiStore.highlightedParamId === 'pedal.sustain'}
            onchange={(v) => syncCoordinator.setParam('pedal.sustain', v)}
          />
          <RotaryKnob
            label="Ctrl / Expr"
            value={pianoStore.getNumber('pedal.ctrl')}
            min={0}
            max={127}
            defaultValue={127}
            displayValue={formatPercent(pianoStore.getNumber('pedal.ctrl'))}
            highlighted={uiStore.highlightedParamId === 'pedal.ctrl'}
            onchange={(v) => syncCoordinator.setParam('pedal.ctrl', v)}
          />
          <div class="pedal-toggles">
            <LedButton
              label="Sostenuto (CC 66)"
              active={pianoStore.getNumber('pedal.sostenuto') === 1}
              highlighted={uiStore.highlightedParamId === 'pedal.sostenuto'}
              onclick={() =>
                syncCoordinator.setParam(
                  'pedal.sostenuto',
                  pianoStore.getNumber('pedal.sostenuto') ? 0 : 1,
                )}
            />
            <LedButton
              label="Una Corda / Soft (CC 67)"
              active={pianoStore.getNumber('pedal.soft') === 1}
              highlighted={uiStore.highlightedParamId === 'pedal.soft'}
              onclick={() =>
                syncCoordinator.setParam(
                  'pedal.soft',
                  pianoStore.getNumber('pedal.soft') ? 0 : 1,
                )}
            />
          </div>
        </div>
      </div>

      <div class="deep-box">
        <div class="studio-card-header">
          <span class="studio-card-title">Nord Piano Size Matrix (Manual p. 10)</span>
        </div>
        <table class="ref-table mono">
          <thead>
            <tr>
              <th>Feature</th>
              <th>Sml</th>
              <th>Med</th>
              <th>Lrg</th>
              <th>XL</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>Stereo & Velocity Mapping</td><td>✓</td><td>✓</td><td>✓</td><td>✓</td></tr>
            <tr><td>Pedal-Down Res (Mid)</td><td>—</td><td>✓</td><td>✓</td><td>✓</td></tr>
            <tr><td>Pedal-Down Res (Full)</td><td>—</td><td>—</td><td>✓</td><td>✓</td></tr>
            <tr><td>Fully Mapped 88 Keys</td><td>—</td><td>—</td><td>—</td><td>✓</td></tr>
          </tbody>
        </table>
      </div>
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

  .size-badge {
    font-size: 11px;
    padding: 2px 7px;
    border-radius: 4px;
    background: rgba(245, 158, 11, 0.2);
    color: var(--accent-piano);
  }

  .head-actions,
  .head-right {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .type-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 12px;
  }

  .slot-jumper {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    color: var(--text-secondary);
  }

  .slot-jumper input {
    width: 56px;
    height: 26px;
    padding: 0 6px;
    border-radius: 4px;
    border: 1px solid var(--border-default);
    background: var(--bg-canvas);
    color: var(--text-primary);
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
    border: 1px solid var(--accent-piano);
    background: var(--bg-canvas);
    color: var(--text-primary);
  }

  .model-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 8px;
  }

  .model-card {
    display: flex;
    flex-direction: column;
    gap: 5px;
    padding: 10px 12px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border-subtle);
    background: var(--bg-canvas);
    text-align: left;
    transition: all 0.12s ease;
  }

  .model-card:hover {
    border-color: var(--border-strong);
    background: var(--bg-elevated);
  }

  .model-card.selected {
    border-color: var(--accent-piano);
    background: color-mix(in srgb, var(--accent-piano) 13%, var(--bg-elevated));
  }

  .model-top {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .model-idx {
    font-size: 10px;
    color: var(--text-muted);
  }

  .model-name {
    flex: 1;
    font-size: 12.5px;
    font-weight: 700;
    color: var(--text-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .model-size {
    font-size: 10px;
    padding: 1px 5px;
    border-radius: 3px;
    background: var(--bg-elevated);
    color: var(--accent-piano);
  }

  .model-char {
    margin: 0;
    font-size: 11px;
    color: var(--text-secondary);
    line-height: 1.35;
  }

  .model-caps {
    display: flex;
    gap: 4px;
    flex-wrap: wrap;
    margin-top: 2px;
  }

  .cap {
    font-size: 9.5px;
    padding: 1px 5px;
    border-radius: 3px;
    background: rgba(148, 163, 184, 0.14);
    color: var(--text-secondary);
  }

  .cap.dyno {
    background: rgba(245, 158, 11, 0.2);
    color: var(--accent-piano);
  }

  .controls-grid {
    display: grid;
    grid-template-columns: 1.5fr 1fr;
    gap: 16px;
  }

  @media (max-width: 920px) {
    .controls-grid {
      grid-template-columns: 1fr;
    }
  }

  .sub-block {
    margin-top: 14px;
    padding-top: 12px;
    border-top: 1px solid var(--border-subtle);
  }

  .sub-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
  }

  .acoustics-row {
    display: flex;
    align-items: flex-end;
    gap: 10px;
    flex-wrap: wrap;
  }

  .level-row {
    margin-top: 14px;
    padding-top: 12px;
    border-top: 1px solid var(--border-subtle);
    display: flex;
    align-items: center;
    gap: 18px;
    flex-wrap: wrap;
  }

  .oct-ped-col {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .ped-btns {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }

  .touch-card {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .touch-note {
    margin: 0;
    font-size: 11.5px;
    color: var(--text-secondary);
    line-height: 1.45;
  }

  .deep-grid {
    display: grid;
    grid-template-columns: 1.1fr 1fr;
    gap: 14px;
  }

  @media (max-width: 860px) {
    .deep-grid {
      grid-template-columns: 1fr;
    }
  }

  .deep-box {
    background: var(--bg-canvas);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    padding: 12px;
  }

  .pedal-knobs {
    display: flex;
    align-items: center;
    gap: 14px;
    flex-wrap: wrap;
  }

  .pedal-toggles {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .ref-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 11px;
  }

  .ref-table th,
  .ref-table td {
    padding: 5px 8px;
    border-bottom: 1px solid var(--border-subtle);
    text-align: center;
  }

  .ref-table th:first-child,
  .ref-table td:first-child {
    text-align: left;
    color: var(--text-secondary);
  }
</style>
