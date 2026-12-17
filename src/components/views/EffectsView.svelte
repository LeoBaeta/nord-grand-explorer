<script lang="ts">
  import {
    bpmToDelayCc,
    formatDelayTempo,
    formatEqGain,
    formatEqMidFreq,
    formatLevel,
    formatModRate,
    formatPercent,
  } from '../../schema';
  import { historyStore, pianoStore, syncCoordinator, uiStore } from '../../state/app.svelte';
  import DeepDiveCard from '../controls/DeepDiveCard.svelte';
  import LedButton from '../controls/LedButton.svelte';
  import RotaryKnob from '../controls/RotaryKnob.svelte';
  import SegmentedToggle from '../controls/SegmentedToggle.svelte';
  import EqCurveCanvas from '../visualizers/EqCurveCanvas.svelte';
  import SignalChainGraph from '../visualizers/SignalChainGraph.svelte';

  const diffs = $derived(historyStore.diffIdsAgainstOtherSlot(pianoStore.values));

  const fx1On = $derived(pianoStore.getNumber('fx1.enable') === 1);
  const fx2On = $derived(pianoStore.getNumber('fx2.enable') === 1);
  const delayOn = $derived(pianoStore.getNumber('delay.enable') === 1);
  const eqOn = $derived(pianoStore.getNumber('eq.enable') === 1);
  const ampOn = $derived(pianoStore.getNumber('amp.enable') === 1);
  const reverbOn = $derived(pianoStore.getNumber('reverb.enable') === 1);

  const ampType = $derived(pianoStore.getNumber('amp.type'));
  const ampDrive = $derived(pianoStore.getNumber('amp.drive'));

  // Tap Tempo state for Delay
  let tapTimes: number[] = [];
  let tapFeedback = $state('');

  function onTapTempo() {
    const now = performance.now();
    if (tapTimes.length > 0 && now - tapTimes[tapTimes.length - 1] > 2000) {
      tapTimes = [];
    }
    tapTimes.push(now);
    if (tapTimes.length > 5) tapTimes.shift();

    if (tapTimes.length >= 2) {
      let sum = 0;
      for (let i = 1; i < tapTimes.length; i++) {
        sum += tapTimes[i] - tapTimes[i - 1];
      }
      const avgMs = sum / (tapTimes.length - 1);
      const bpm = Math.round(Math.max(40, Math.min(240, 60000 / avgMs)));
      syncCoordinator.setParam('delay.rate', bpmToDelayCc(bpm));
      tapFeedback = `${bpm} BPM`;
    } else {
      tapFeedback = 'Tap…';
    }
  }

  function resetEqFlat() {
    syncCoordinator.beginGesture('Reset EQ Flat');
    syncCoordinator.setParam('eq.bass', 64);
    syncCoordinator.setParam('eq.mid', 64);
    syncCoordinator.setParam('eq.midFreq', 54);
    syncCoordinator.setParam('eq.treble', 64);
    syncCoordinator.endGesture();
  }

  const FX_RECIPES: readonly {
    name: string;
    desc: string;
    values: Record<string, number>;
  }[] = [
    {
      name: '70s Rhodes Suitcase',
      desc: 'Stereo Auto-Pan 2 + Twin Tube Amp + Warm Mid Scoop + Stage Reverb',
      values: {
        'fx1.enable': 1, 'fx1.source': 0, 'fx1.type': 4, 'fx1.rate': 48,
        'fx2.enable': 0, 'delay.enable': 0,
        'eq.enable': 1, 'eq.source': 0, 'eq.bass': 74, 'eq.mid': 56, 'eq.midFreq': 48, 'eq.treble': 78,
        'amp.enable': 1, 'amp.source': 0, 'amp.type': 2, 'amp.drive': 38,
        'reverb.enable': 1, 'reverb.type': 1, 'reverb.bright': 0, 'reverb.dryWet': 38,
      },
    },
    {
      name: 'Clavinet Funk Wah',
      desc: 'Velocity Auto-Wah (Ctrl Ped) + Small Amp Grit + Tight Room',
      values: {
        'fx1.enable': 1, 'fx1.source': 0, 'fx1.type': 6, 'fx1.ctrlPed': 1, 'fx1.rate': 62,
        'fx2.enable': 0, 'delay.enable': 0,
        'eq.enable': 1, 'eq.source': 0, 'eq.bass': 70, 'eq.mid': 74, 'eq.midFreq': 66, 'eq.treble': 72,
        'amp.enable': 1, 'amp.source': 0, 'amp.type': 0, 'amp.drive': 54,
        'reverb.enable': 1, 'reverb.type': 0, 'reverb.bright': 1, 'reverb.dryWet': 18,
      },
    },
    {
      name: 'Ambient Felt & Tape',
      desc: 'Deep Chorus on Synth + Atmospheric Delay + Lush Hall Reverb',
      values: {
        'fx1.enable': 0,
        'fx2.enable': 1, 'fx2.source': 1, 'fx2.type': 4, 'fx2.deep': 1, 'fx2.rate': 28,
        'delay.enable': 1, 'delay.source': 0, 'delay.dryWet': 34, 'delay.rate': 36, 'delay.feedback': 2,
        'eq.enable': 0, 'amp.enable': 0,
        'reverb.enable': 1, 'reverb.type': 2, 'reverb.bright': 0, 'reverb.dryWet': 62,
      },
    },
    {
      name: 'Stage Piano Clarity',
      desc: 'Gentle Compressor + Upper-Mid Cut + Bright Stage Reverb',
      values: {
        'fx1.enable': 0, 'fx2.enable': 0, 'delay.enable': 0,
        'eq.enable': 1, 'eq.source': 0, 'eq.bass': 60, 'eq.mid': 68, 'eq.midFreq': 70, 'eq.treble': 72,
        'amp.enable': 1, 'amp.source': 0, 'amp.type': 4, 'amp.drive': 34,
        'reverb.enable': 1, 'reverb.type': 1, 'reverb.bright': 1, 'reverb.dryWet': 30,
      },
    },
    {
      name: 'Bypass All FX (Dry)',
      desc: 'Disengage all 6 effect blocks for pure dry acoustic tone',
      values: {
        'fx1.enable': 0, 'fx2.enable': 0, 'delay.enable': 0,
        'eq.enable': 0, 'amp.enable': 0, 'reverb.enable': 0,
      },
    },
  ];

  function applyRecipe(recipe: (typeof FX_RECIPES)[number]) {
    syncCoordinator.beginGesture(`Apply ${recipe.name}`);
    for (const [id, val] of Object.entries(recipe.values)) {
      syncCoordinator.setParam(id, val);
    }
    syncCoordinator.endGesture();
  }
</script>

<div class="view-root" style="--accent: var(--accent-effects);">
  <div class="view-head">
    <div>
      <span class="layer-badge">Layer 1 · Effects & EQ</span>
      <h2 class="view-title">Nord Grand Effects Rack</h2>
    </div>
    <div class="head-actions">
      <button
        type="button"
        class="btn btn-sm"
        onclick={() =>
          syncCoordinator.randomizeSections(
            ['fx1', 'fx2', 'delay', 'eq', 'amp', 'reverb'],
            'Randomize Effects',
          )}
      >
        Randomize FX
      </button>
    </div>
  </div>

  <!-- Live Signal Chain -->
  <div class="studio-card">
    <div class="studio-card-header">
      <span class="studio-card-title">Interactive Signal Routing Chain</span>
      <span class="cc-tag">Per-Block Piano / Synth Source</span>
    </div>
    <SignalChainGraph />
  </div>

  <!-- 6-Block Effects Rack -->
  <div class="fx-grid">
    <!-- EFFECTS 1 -->
    <div class="studio-card fx-card" class:active={fx1On}>
      <div class="studio-card-header">
        <LedButton
          label="EFFECTS 1"
          active={fx1On}
          highlighted={uiStore.highlightedParamId === 'fx1.enable'}
          onclick={() => syncCoordinator.setParam('fx1.enable', fx1On ? 0 : 1)}
        />
        <SegmentedToggle
          compact
          options={['Piano', 'Synth']}
          value={pianoStore.getNumber('fx1.source')}
          highlighted={uiStore.highlightedParamId === 'fx1.source'}
          onchange={(v) => syncCoordinator.setParam('fx1.source', v)}
        />
      </div>

      <SegmentedToggle
        label="Modulation Type (CC 83)"
        compact
        options={['Trem 1', 'Trem 2', 'Trem 3', 'Pan 1', 'Pan 2', 'Pan 3', 'Wah', 'RM']}
        value={pianoStore.getNumber('fx1.type')}
        disabled={!fx1On}
        highlighted={uiStore.highlightedParamId === 'fx1.type'}
        onchange={(v) => syncCoordinator.setParam('fx1.type', v)}
      />

      <div class="fx-bottom">
        <RotaryKnob
          label="Rate / Sweep"
          value={pianoStore.getNumber('fx1.rate')}
          min={0}
          max={127}
          defaultValue={54}
          displayValue={formatModRate(pianoStore.getNumber('fx1.rate'))}
          diffed={diffs.has('fx1.rate')}
          locked={syncCoordinator.lockedParams.has('fx1.rate')}
          highlighted={uiStore.highlightedParamId === 'fx1.rate'}
          disabled={!fx1On}
          onchange={(v) => syncCoordinator.setParam('fx1.rate', v)}
          ongesturestart={() => syncCoordinator.beginGesture('FX1 Rate')}
          ongestureend={() => syncCoordinator.endGesture()}
          ontogglelock={() => syncCoordinator.toggleLock('fx1.rate')}
        />
        <LedButton
          label="Ctrl Ped (CC 85)"
          active={pianoStore.getNumber('fx1.ctrlPed') === 1}
          disabled={!fx1On}
          highlighted={uiStore.highlightedParamId === 'fx1.ctrlPed'}
          onclick={() =>
            syncCoordinator.setParam(
              'fx1.ctrlPed',
              pianoStore.getNumber('fx1.ctrlPed') ? 0 : 1,
            )}
        />
      </div>
    </div>

    <!-- EFFECTS 2 -->
    <div class="studio-card fx-card" class:active={fx2On}>
      <div class="studio-card-header">
        <LedButton
          label="EFFECTS 2"
          active={fx2On}
          highlighted={uiStore.highlightedParamId === 'fx2.enable'}
          onclick={() => syncCoordinator.setParam('fx2.enable', fx2On ? 0 : 1)}
        />
        <SegmentedToggle
          compact
          options={['Piano', 'Synth']}
          value={pianoStore.getNumber('fx2.source')}
          highlighted={uiStore.highlightedParamId === 'fx2.source'}
          onchange={(v) => syncCoordinator.setParam('fx2.source', v)}
        />
      </div>

      <SegmentedToggle
        label="Modulation Type (CC 87)"
        compact
        options={['Phaser 1', 'Phaser 2', 'Flanger', 'Chorus 1', 'Chorus 2', 'Vibe']}
        value={pianoStore.getNumber('fx2.type')}
        disabled={!fx2On}
        highlighted={uiStore.highlightedParamId === 'fx2.type'}
        onchange={(v) => syncCoordinator.setParam('fx2.type', v)}
      />

      <div class="fx-bottom">
        <RotaryKnob
          label="Rate"
          value={pianoStore.getNumber('fx2.rate')}
          min={0}
          max={127}
          defaultValue={44}
          displayValue={formatModRate(pianoStore.getNumber('fx2.rate'))}
          diffed={diffs.has('fx2.rate')}
          locked={syncCoordinator.lockedParams.has('fx2.rate')}
          highlighted={uiStore.highlightedParamId === 'fx2.rate'}
          disabled={!fx2On}
          onchange={(v) => syncCoordinator.setParam('fx2.rate', v)}
          ongesturestart={() => syncCoordinator.beginGesture('FX2 Rate')}
          ongestureend={() => syncCoordinator.endGesture()}
          ontogglelock={() => syncCoordinator.toggleLock('fx2.rate')}
        />
        <LedButton
          label="Deep Mode (CC 89)"
          active={pianoStore.getNumber('fx2.deep') === 1}
          disabled={!fx2On}
          highlighted={uiStore.highlightedParamId === 'fx2.deep'}
          onclick={() =>
            syncCoordinator.setParam('fx2.deep', pianoStore.getNumber('fx2.deep') ? 0 : 1)}
        />
      </div>
    </div>

    <!-- DELAY -->
    <div class="studio-card fx-card" class:active={delayOn}>
      <div class="studio-card-header">
        <LedButton
          label="DELAY"
          active={delayOn}
          highlighted={uiStore.highlightedParamId === 'delay.enable'}
          onclick={() => syncCoordinator.setParam('delay.enable', delayOn ? 0 : 1)}
        />
        <SegmentedToggle
          compact
          options={['Piano', 'Synth']}
          value={pianoStore.getNumber('delay.source')}
          highlighted={uiStore.highlightedParamId === 'delay.source'}
          onchange={(v) => syncCoordinator.setParam('delay.source', v)}
        />
      </div>

      <div class="delay-knobs">
        <RotaryKnob
          label="Dry / Wet"
          value={pianoStore.getNumber('delay.dryWet')}
          min={0}
          max={127}
          defaultValue={38}
          displayValue={formatPercent(pianoStore.getNumber('delay.dryWet'))}
          diffed={diffs.has('delay.dryWet')}
          locked={syncCoordinator.lockedParams.has('delay.dryWet')}
          highlighted={uiStore.highlightedParamId === 'delay.dryWet'}
          disabled={!delayOn}
          onchange={(v) => syncCoordinator.setParam('delay.dryWet', v)}
          ongesturestart={() => syncCoordinator.beginGesture('Delay Mix')}
          ongestureend={() => syncCoordinator.endGesture()}
          ontogglelock={() => syncCoordinator.toggleLock('delay.dryWet')}
        />
        <RotaryKnob
          label="Tempo"
          value={pianoStore.getNumber('delay.rate')}
          min={0}
          max={127}
          defaultValue={51}
          displayValue={formatDelayTempo(pianoStore.getNumber('delay.rate'))}
          diffed={diffs.has('delay.rate')}
          locked={syncCoordinator.lockedParams.has('delay.rate')}
          highlighted={uiStore.highlightedParamId === 'delay.rate'}
          disabled={!delayOn}
          onchange={(v) => syncCoordinator.setParam('delay.rate', v)}
          ongesturestart={() => syncCoordinator.beginGesture('Delay Tempo')}
          ongestureend={() => syncCoordinator.endGesture()}
          ontogglelock={() => syncCoordinator.toggleLock('delay.rate')}
        />
        <div class="tap-col">
          <button
            type="button"
            class="btn btn-accent"
            disabled={!delayOn}
            onclick={onTapTempo}
          >
            Tap Tempo
          </button>
          {#if tapFeedback}
            <span class="tap-val mono">{tapFeedback}</span>
          {/if}
        </div>
      </div>

      <SegmentedToggle
        label="Feedback Taps (CC 95)"
        compact
        options={['Single', '1', '2', '3']}
        value={pianoStore.getNumber('delay.feedback')}
        disabled={!delayOn}
        highlighted={uiStore.highlightedParamId === 'delay.feedback'}
        onchange={(v) => syncCoordinator.setParam('delay.feedback', v)}
      />
    </div>

    <!-- AMP / COMP -->
    <div class="studio-card fx-card" class:active={ampOn}>
      <div class="studio-card-header">
        <LedButton
          label="AMP / COMP"
          active={ampOn}
          highlighted={uiStore.highlightedParamId === 'amp.enable'}
          onclick={() => syncCoordinator.setParam('amp.enable', ampOn ? 0 : 1)}
        />
        <SegmentedToggle
          compact
          options={['Piano', 'Synth']}
          value={pianoStore.getNumber('amp.source')}
          highlighted={uiStore.highlightedParamId === 'amp.source'}
          onchange={(v) => syncCoordinator.setParam('amp.source', v)}
        />
      </div>

      <SegmentedToggle
        label="Amp Sim / Distortion / Compressor (CC 100)"
        compact
        options={['Small', 'JC', 'Twin', 'Dist', 'Comp']}
        value={ampType}
        disabled={!ampOn}
        highlighted={uiStore.highlightedParamId === 'amp.type'}
        onchange={(v) => syncCoordinator.setParam('amp.type', v)}
      />

      <div class="fx-bottom">
        <RotaryKnob
          label={ampType === 4 ? 'Comp Amount' : 'Drive'}
          size="lg"
          value={ampDrive}
          min={0}
          max={127}
          defaultValue={32}
          displayValue={formatLevel(ampDrive)}
          diffed={diffs.has('amp.drive')}
          locked={syncCoordinator.lockedParams.has('amp.drive')}
          highlighted={uiStore.highlightedParamId === 'amp.drive'}
          disabled={!ampOn}
          onchange={(v) => syncCoordinator.setParam('amp.drive', v)}
          ongesturestart={() => syncCoordinator.beginGesture('Amp Drive')}
          ongestureend={() => syncCoordinator.endGesture()}
          ontogglelock={() => syncCoordinator.toggleLock('amp.drive')}
        />
        <div class="amp-meter">
          <span class="meter-lbl mono">
            {ampType === 4 ? 'GAIN REDUCTION' : 'TUBE SATURATION'}
          </span>
          <div class="meter-bar">
            <div
              class="meter-fill"
              class:hot={ampDrive > 85}
              style="width: {ampOn ? ((ampDrive / 127) * 100).toFixed(0) : 0}%;"
            ></div>
          </div>
          <span class="amp-desc">
            {#if ampType === 0}Reed EP built-in tube speaker combo
            {:else if ampType === 1}Classic solid-state stereo Jazz Chorus
            {:else if ampType === 2}Classic Twin 2×12 tube combo cabinet
            {:else if ampType === 3}Warm tube overdrive to screaming saturation
            {:else}Tight, punchy stage dynamics compressor{/if}
          </span>
        </div>
      </div>
    </div>

    <!-- 3-BAND EQUALIZER (Wide Card) -->
    <div class="studio-card fx-card eq-wide" class:active={eqOn}>
      <div class="studio-card-header">
        <div class="eq-left">
          <LedButton
            label="3-BAND EQUALIZER"
            active={eqOn}
            highlighted={uiStore.highlightedParamId === 'eq.enable'}
            onclick={() => syncCoordinator.setParam('eq.enable', eqOn ? 0 : 1)}
          />
          <button type="button" class="btn btn-sm" onclick={resetEqFlat}>Flat</button>
        </div>
        <SegmentedToggle
          compact
          options={['Piano', 'Synth']}
          value={pianoStore.getNumber('eq.source')}
          highlighted={uiStore.highlightedParamId === 'eq.source'}
          onchange={(v) => syncCoordinator.setParam('eq.source', v)}
        />
      </div>

      <EqCurveCanvas
        enabled={eqOn}
        bass={pianoStore.getNumber('eq.bass')}
        mid={pianoStore.getNumber('eq.mid')}
        midFreq={pianoStore.getNumber('eq.midFreq')}
        treble={pianoStore.getNumber('eq.treble')}
        onchangeBass={(v) => syncCoordinator.setParam('eq.bass', v)}
        onchangeMid={(v) => syncCoordinator.setParam('eq.mid', v)}
        onchangeMidFreq={(v) => syncCoordinator.setParam('eq.midFreq', v)}
        onchangeTreble={(v) => syncCoordinator.setParam('eq.treble', v)}
        ongesturestart={() => syncCoordinator.beginGesture('EQ Curve')}
        ongestureend={() => syncCoordinator.endGesture()}
      />

      <div class="eq-knobs">
        <RotaryKnob
          label="Bass 100Hz"
          value={pianoStore.getNumber('eq.bass')}
          min={0}
          max={127}
          defaultValue={64}
          bipolar
          displayValue={formatEqGain(pianoStore.getNumber('eq.bass'))}
          diffed={diffs.has('eq.bass')}
          locked={syncCoordinator.lockedParams.has('eq.bass')}
          highlighted={uiStore.highlightedParamId === 'eq.bass'}
          disabled={!eqOn}
          onchange={(v) => syncCoordinator.setParam('eq.bass', v)}
          ongesturestart={() => syncCoordinator.beginGesture('EQ Bass')}
          ongestureend={() => syncCoordinator.endGesture()}
          ontogglelock={() => syncCoordinator.toggleLock('eq.bass')}
        />
        <RotaryKnob
          label="Mid Gain"
          value={pianoStore.getNumber('eq.mid')}
          min={0}
          max={127}
          defaultValue={64}
          bipolar
          displayValue={formatEqGain(pianoStore.getNumber('eq.mid'))}
          diffed={diffs.has('eq.mid')}
          locked={syncCoordinator.lockedParams.has('eq.mid')}
          highlighted={uiStore.highlightedParamId === 'eq.mid'}
          disabled={!eqOn}
          onchange={(v) => syncCoordinator.setParam('eq.mid', v)}
          ongesturestart={() => syncCoordinator.beginGesture('EQ Mid')}
          ongestureend={() => syncCoordinator.endGesture()}
          ontogglelock={() => syncCoordinator.toggleLock('eq.mid')}
        />
        <RotaryKnob
          label="Mid Freq"
          value={pianoStore.getNumber('eq.midFreq')}
          min={0}
          max={127}
          defaultValue={54}
          displayValue={formatEqMidFreq(pianoStore.getNumber('eq.midFreq'))}
          diffed={diffs.has('eq.midFreq')}
          locked={syncCoordinator.lockedParams.has('eq.midFreq')}
          highlighted={uiStore.highlightedParamId === 'eq.midFreq'}
          disabled={!eqOn}
          onchange={(v) => syncCoordinator.setParam('eq.midFreq', v)}
          ongesturestart={() => syncCoordinator.beginGesture('EQ Mid Freq')}
          ongestureend={() => syncCoordinator.endGesture()}
          ontogglelock={() => syncCoordinator.toggleLock('eq.midFreq')}
        />
        <RotaryKnob
          label="Treble 4kHz"
          value={pianoStore.getNumber('eq.treble')}
          min={0}
          max={127}
          defaultValue={64}
          bipolar
          displayValue={formatEqGain(pianoStore.getNumber('eq.treble'))}
          diffed={diffs.has('eq.treble')}
          locked={syncCoordinator.lockedParams.has('eq.treble')}
          highlighted={uiStore.highlightedParamId === 'eq.treble'}
          disabled={!eqOn}
          onchange={(v) => syncCoordinator.setParam('eq.treble', v)}
          ongesturestart={() => syncCoordinator.beginGesture('EQ Treble')}
          ongestureend={() => syncCoordinator.endGesture()}
          ontogglelock={() => syncCoordinator.toggleLock('eq.treble')}
        />
      </div>
    </div>

    <!-- GLOBAL REVERB -->
    <div class="studio-card fx-card" class:active={reverbOn}>
      <div class="studio-card-header">
        <LedButton
          label="GLOBAL REVERB"
          active={reverbOn}
          highlighted={uiStore.highlightedParamId === 'reverb.enable'}
          onclick={() => syncCoordinator.setParam('reverb.enable', reverbOn ? 0 : 1)}
        />
        <span class="cc-tag">ALL ENGINES</span>
      </div>

      <SegmentedToggle
        label="Space Algorithm (CC 115)"
        options={['Room', 'Stage', 'Hall']}
        value={pianoStore.getNumber('reverb.type')}
        disabled={!reverbOn}
        highlighted={uiStore.highlightedParamId === 'reverb.type'}
        onchange={(v) => syncCoordinator.setParam('reverb.type', v)}
      />

      <div class="fx-bottom">
        <RotaryKnob
          label="Dry / Wet"
          size="lg"
          value={pianoStore.getNumber('reverb.dryWet')}
          min={0}
          max={127}
          defaultValue={38}
          displayValue={formatPercent(pianoStore.getNumber('reverb.dryWet'))}
          diffed={diffs.has('reverb.dryWet')}
          locked={syncCoordinator.lockedParams.has('reverb.dryWet')}
          highlighted={uiStore.highlightedParamId === 'reverb.dryWet'}
          disabled={!reverbOn}
          onchange={(v) => syncCoordinator.setParam('reverb.dryWet', v)}
          ongesturestart={() => syncCoordinator.beginGesture('Reverb Mix')}
          ongestureend={() => syncCoordinator.endGesture()}
          ontogglelock={() => syncCoordinator.toggleLock('reverb.dryWet')}
        />
        <div class="rev-col">
          <LedButton
            label="Bright Mode (CC 112)"
            active={pianoStore.getNumber('reverb.bright') === 1}
            disabled={!reverbOn}
            highlighted={uiStore.highlightedParamId === 'reverb.bright'}
            onclick={() =>
              syncCoordinator.setParam(
                'reverb.bright',
                pianoStore.getNumber('reverb.bright') ? 0 : 1,
              )}
          />
          <span class="amp-desc">
            {#if pianoStore.getNumber('reverb.type') === 0}Short intimate studio room reflections
            {:else if pianoStore.getNumber('reverb.type') === 1}Medium concert stage ambience
            {:else}Spacious grand concert hall tail{/if}
          </span>
        </div>
      </div>
    </div>
  </div>

  <!-- Layer 2 · Deep Dive: Stage Effect Recipes -->
  <DeepDiveCard
    title="Stage Effect Chain Recipes"
    subtitle="Instant multi-block combinations inspired by classic Nord Grand stage rigs"
    open={uiStore.isDeepDiveOpen('effects')}
    ontoggle={() => uiStore.toggleDeepDive('effects')}
  >
    <div class="recipe-grid">
      {#each FX_RECIPES as r (r.name)}
        <button type="button" class="recipe-card" onclick={() => applyRecipe(r)}>
          <div class="recipe-name">{r.name}</div>
          <p class="recipe-desc">{r.desc}</p>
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
  }

  .view-title {
    margin: 4px 0 0;
    font-size: 20px;
    font-weight: 700;
  }

  .fx-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(300px, 1fr));
    gap: 14px;
  }

  @media (max-width: 900px) {
    .fx-grid {
      grid-template-columns: 1fr;
    }
  }

  .fx-card {
    display: flex;
    flex-direction: column;
    gap: 12px;
    transition: border-color 0.14s ease;
  }

  .fx-card.active {
    border-color: color-mix(in srgb, var(--accent-effects) 45%, var(--border-subtle));
  }

  .fx-bottom {
    display: flex;
    align-items: center;
    gap: 16px;
    flex-wrap: wrap;
    margin-top: auto;
  }

  .delay-knobs {
    display: flex;
    align-items: center;
    justify-content: space-around;
    gap: 10px;
  }

  .tap-col {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
  }

  .tap-val {
    font-size: 10.5px;
    color: var(--accent-effects);
  }

  .amp-meter {
    flex: 1;
    min-width: 150px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .meter-lbl {
    font-size: 9.5px;
    color: var(--text-muted);
    letter-spacing: 0.06em;
  }

  .meter-bar {
    height: 8px;
    border-radius: 4px;
    background: var(--bg-canvas);
    border: 1px solid var(--border-subtle);
    overflow: hidden;
  }

  .meter-fill {
    height: 100%;
    background: linear-gradient(90deg, #22c55e, #f59e0b);
    transition: width 0.08s ease;
  }

  .meter-fill.hot {
    background: linear-gradient(90deg, #f59e0b, #ef4444);
  }

  .amp-desc {
    font-size: 11px;
    color: var(--text-muted);
  }

  .eq-left {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .eq-knobs {
    display: flex;
    justify-content: space-around;
    gap: 8px;
    flex-wrap: wrap;
  }

  .rev-col {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    flex: 1;
  }

  .recipe-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
    gap: 10px;
  }

  .recipe-card {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 10px 12px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border-subtle);
    background: var(--bg-canvas);
    text-align: left;
  }

  .recipe-card:hover {
    border-color: var(--accent-effects);
    background: var(--bg-elevated);
  }

  .recipe-name {
    font-size: 12.5px;
    font-weight: 700;
  }

  .recipe-desc {
    margin: 0;
    font-size: 11px;
    color: var(--text-secondary);
  }
</style>
