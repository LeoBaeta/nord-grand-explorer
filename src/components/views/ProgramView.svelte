<script lang="ts">
  import { BANK_LETTERS, formatProgramSlot } from '../../protocol/midi-codec';
  import {
    formatLevel,
    formatPan,
    SPLIT_POINT_LABELS,
    SPLIT_WIDTH_LABELS,
  } from '../../schema';
  import { historyStore, pianoStore, syncCoordinator, uiStore } from '../../state/app.svelte';
  import Fader from '../controls/Fader.svelte';
  import LedButton from '../controls/LedButton.svelte';
  import RotaryKnob from '../controls/RotaryKnob.svelte';
  import SegmentedToggle from '../controls/SegmentedToggle.svelte';
  import ProgramBrowserModal from '../modals/ProgramBrowserModal.svelte';
  import KeyboardSplitCanvas from '../visualizers/KeyboardSplitCanvas.svelte';
  import NordOledDisplay from '../visualizers/NordOledDisplay.svelte';
  import SignalChainGraph from '../visualizers/SignalChainGraph.svelte';

  let browserOpen = $state(false);

  const diffs = $derived(historyStore.diffIdsAgainstOtherSlot(pianoStore.values));
  const isLive = $derived(pianoStore.getNumber('sel.isLive') === 1);
  const activeBank = $derived(pianoStore.getNumber('sel.programBank'));
  const activeSlot = $derived(pianoStore.getNumber('sel.programSlot'));
  const activePage = $derived(Math.floor(activeSlot / 5));
  const activeLive = $derived(pianoStore.getNumber('sel.liveSlot'));

  const pianoOn = $derived(pianoStore.getNumber('piano.enable') === 1);
  const synthOn = $derived(pianoStore.getNumber('synth.enable') === 1);
  const splitMode = $derived(pianoStore.getNumber('global.kbdSplit'));

  function selectPage(pageIdx: number) {
    const slotInPage = activeSlot % 5;
    syncCoordinator.selectProgram(activeBank, pageIdx * 5 + slotInPage);
  }

  function selectSlotInPage(idxInPage: number) {
    syncCoordinator.selectProgram(activeBank, activePage * 5 + idxInPage);
  }
</script>

<div class="view-root" style="--accent: var(--accent-program);">
  <div class="view-head">
    <div>
      <span class="layer-badge">Program & Stage</span>
      <h2 class="view-title">Nord Grand Stage Console</h2>
    </div>
    <div class="head-actions">
      <button type="button" class="btn btn-accent" onclick={() => (browserOpen = true)}>
        Browse 400 Programs & Live
      </button>
    </div>
  </div>

  <!-- Top Grid: OLED + Bank/Page Selector + Dual-Engine Mixer -->
  <div class="top-grid">
    <!-- Left Column: Authentic OLED + Quick Program 1-5 & Live Mode -->
    <div class="studio-card oled-card">
      <div class="studio-card-header">
        <span class="studio-card-title">Program Display & Selection</span>
        <span class="cc-tag">MSB 0 / 6</span>
      </div>

      <NordOledDisplay />

      <!-- Quick Bank A..P + Page 1..5 + Program 1..5 Hardware Strip -->
      <div class="prog-nav">
        <div class="nav-row">
          <span class="nav-lbl">Bank</span>
          <div class="bank-mini">
            {#each BANK_LETTERS.slice(0, 8) as b, i (b)}
              <button
                type="button"
                class="mini-btn mono"
                class:active={!isLive && activeBank === i}
                onclick={() => syncCoordinator.selectProgram(i, activeSlot)}
              >
                {b}
              </button>
            {/each}
            <button type="button" class="mini-btn more" onclick={() => (browserOpen = true)}>
              I–P…
            </button>
          </div>
        </div>

        <div class="nav-row">
          <span class="nav-lbl">Page</span>
          <div class="btn-strip">
            {#each [0, 1, 2, 3, 4] as pg (pg)}
              <button
                type="button"
                class="mini-btn mono"
                class:active={!isLive && activePage === pg}
                onclick={() => selectPage(pg)}
              >
                P{pg + 1}
              </button>
            {/each}
          </div>
        </div>

        <div class="nav-row">
          <span class="nav-lbl">Prog 1–5</span>
          <div class="btn-strip">
            {#each [0, 1, 2, 3, 4] as s (s)}
              {@const code = formatProgramSlot(activeBank, activePage * 5 + s)}
              <button
                type="button"
                class="prog-hw-btn mono"
                class:active={!isLive && activeSlot === activePage * 5 + s}
                onclick={() => selectSlotInPage(s)}
                title={pianoStore.getProgramLabel(activeBank, activePage * 5 + s)}
              >
                {s + 1}
                <span class="sub-code">{code}</span>
              </button>
            {/each}
          </div>
        </div>

        <div class="nav-row">
          <span class="nav-lbl">Live Mode</span>
          <div class="btn-strip">
            {#each [0, 1, 2, 3, 4] as l (l)}
              <button
                type="button"
                class="live-btn mono"
                class:active={isLive && activeLive === l}
                onclick={() => syncCoordinator.selectLiveSlot(l)}
              >
                L{l + 1}
              </button>
            {/each}
          </div>
        </div>
      </div>
    </div>

    <!-- Right Column: Dual-Engine Stage Mixer -->
    <div class="studio-card mixer-card">
      <div class="studio-card-header">
        <span class="studio-card-title">Dual-Engine Stage Mixer</span>
        <span class="cc-tag">CC 7 / 10 / 33–35 / 42–44</span>
      </div>

      <div class="mixer-channels">
        <!-- Piano Channel -->
        <div class="channel" style="--accent: var(--accent-piano);">
          <div class="ch-head">
            <LedButton
              label="PIANO"
              active={pianoOn}
              highlighted={uiStore.highlightedParamId === 'piano.enable'}
              onclick={() => syncCoordinator.setParam('piano.enable', pianoOn ? 0 : 1)}
            />
          </div>
          <Fader
            label="Level"
            value={pianoStore.getNumber('piano.level')}
            defaultValue={110}
            displayValue={formatLevel(pianoStore.getNumber('piano.level'))}
            disabled={!pianoOn}
            highlighted={uiStore.highlightedParamId === 'piano.level'}
            onchange={(v) => syncCoordinator.setParam('piano.level', v)}
            ongesturestart={() => syncCoordinator.beginGesture('Piano Level')}
            ongestureend={() => syncCoordinator.endGesture()}
          />
          <SegmentedToggle
            compact
            options={['-1', '0', '+1']}
            value={pianoStore.getNumber('piano.octave')}
            disabled={!pianoOn}
            onchange={(v) => syncCoordinator.setParam('piano.octave', v)}
          />
          <div class="ped-pair">
            <LedButton
              compact
              label="Sust"
              active={pianoStore.getNumber('piano.sustainPed') === 1}
              disabled={!pianoOn}
              onclick={() =>
                syncCoordinator.setParam(
                  'piano.sustainPed',
                  pianoStore.getNumber('piano.sustainPed') ? 0 : 1,
                )}
            />
            <LedButton
              compact
              label="VolP"
              active={pianoStore.getNumber('piano.volPed') === 1}
              disabled={!pianoOn}
              onclick={() =>
                syncCoordinator.setParam(
                  'piano.volPed',
                  pianoStore.getNumber('piano.volPed') ? 0 : 1,
                )}
            />
          </div>
        </div>

        <!-- Sample Synth Channel -->
        <div class="channel" style="--accent: var(--accent-synth);">
          <div class="ch-head">
            <LedButton
              label="SYNTH"
              active={synthOn}
              highlighted={uiStore.highlightedParamId === 'synth.enable'}
              onclick={() => syncCoordinator.setParam('synth.enable', synthOn ? 0 : 1)}
            />
          </div>
          <Fader
            label="Level"
            value={pianoStore.getNumber('synth.level')}
            defaultValue={82}
            displayValue={formatLevel(pianoStore.getNumber('synth.level'))}
            disabled={!synthOn}
            highlighted={uiStore.highlightedParamId === 'synth.level'}
            onchange={(v) => syncCoordinator.setParam('synth.level', v)}
            ongesturestart={() => syncCoordinator.beginGesture('Synth Level')}
            ongestureend={() => syncCoordinator.endGesture()}
          />
          <SegmentedToggle
            compact
            options={['-1', '0', '+1']}
            value={pianoStore.getNumber('synth.octave')}
            disabled={!synthOn}
            onchange={(v) => syncCoordinator.setParam('synth.octave', v)}
          />
          <div class="ped-pair">
            <LedButton
              compact
              label="Sust"
              active={pianoStore.getNumber('synth.sustainPed') === 1}
              disabled={!synthOn}
              onclick={() =>
                syncCoordinator.setParam(
                  'synth.sustainPed',
                  pianoStore.getNumber('synth.sustainPed') ? 0 : 1,
                )}
            />
            <LedButton
              compact
              label="VolP"
              active={pianoStore.getNumber('synth.volPed') === 1}
              disabled={!synthOn}
              onclick={() =>
                syncCoordinator.setParam(
                  'synth.volPed',
                  pianoStore.getNumber('synth.volPed') ? 0 : 1,
                )}
            />
          </div>
        </div>

        <!-- Master / Global Output -->
        <div class="channel master">
          <div class="ch-title mono">MASTER</div>
          <RotaryKnob
            label="Ch Volume"
            value={pianoStore.getNumber('global.volume')}
            min={0}
            max={127}
            defaultValue={112}
            displayValue={formatLevel(pianoStore.getNumber('global.volume'))}
            diffed={diffs.has('global.volume')}
            highlighted={uiStore.highlightedParamId === 'global.volume'}
            onchange={(v) => syncCoordinator.setParam('global.volume', v)}
            ongesturestart={() => syncCoordinator.beginGesture('Volume')}
            ongestureend={() => syncCoordinator.endGesture()}
          />
          <RotaryKnob
            label="Stereo Pan"
            value={pianoStore.getNumber('global.pan')}
            min={0}
            max={127}
            defaultValue={64}
            bipolar
            displayValue={formatPan(pianoStore.getNumber('global.pan'))}
            diffed={diffs.has('global.pan')}
            highlighted={uiStore.highlightedParamId === 'global.pan'}
            onchange={(v) => syncCoordinator.setParam('global.pan', v)}
            ongesturestart={() => syncCoordinator.beginGesture('Pan')}
            ongestureend={() => syncCoordinator.endGesture()}
          />
        </div>
      </div>
    </div>
  </div>

  <!-- Keyboard Split & 88-Key Kawai Keybed -->
  <div class="studio-card">
    <div class="studio-card-header">
      <span class="studio-card-title">88-Key Kawai Keybed · Layer & Split Zones</span>
      <span class="cc-tag">CC 3 (KBD Split)</span>
    </div>

    <div class="split-controls">
      <SegmentedToggle
        label="KBD Split Mode"
        options={['Off (Layer)', 'PNO | SYNT', 'SYNT | PNO']}
        value={splitMode}
        highlighted={uiStore.highlightedParamId === 'global.kbdSplit'}
        onchange={(v) => syncCoordinator.setParam('global.kbdSplit', v)}
      />
      <SegmentedToggle
        label="Split Point (Visual)"
        options={SPLIT_POINT_LABELS}
        value={pianoStore.getNumber('global.splitPos')}
        disabled={splitMode === 0}
        compact
        onchange={(v) => syncCoordinator.setParam('global.splitPos', v)}
      />
      <SegmentedToggle
        label="Cross-Fade Width (Visual)"
        options={SPLIT_WIDTH_LABELS}
        value={pianoStore.getNumber('global.splitWidth')}
        disabled={splitMode === 0}
        compact
        onchange={(v) => syncCoordinator.setParam('global.splitWidth', v)}
      />
    </div>

    <KeyboardSplitCanvas />
  </div>

  <!-- Interactive Signal Routing -->
  <div class="studio-card">
    <div class="studio-card-header">
      <span class="studio-card-title">Live Effects Signal Routing</span>
      <button type="button" class="btn btn-sm" onclick={() => uiStore.navigate('effects')}>
        Open Effects Rack →
      </button>
    </div>
    <SignalChainGraph />
  </div>
</div>

<ProgramBrowserModal open={browserOpen} onclose={() => (browserOpen = false)} />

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
    letter-spacing: -0.02em;
  }

  .top-grid {
    display: grid;
    grid-template-columns: minmax(340px, 1.15fr) minmax(360px, 1fr);
    gap: 16px;
  }

  @media (max-width: 960px) {
    .top-grid {
      grid-template-columns: 1fr;
    }
  }

  .oled-card {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .prog-nav {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .nav-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .nav-lbl {
    width: 62px;
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--text-muted);
    flex-shrink: 0;
  }

  .bank-mini,
  .btn-strip {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    flex: 1;
  }

  .mini-btn,
  .live-btn {
    height: 24px;
    min-width: 28px;
    padding: 0 7px;
    border-radius: 4px;
    border: 1px solid var(--border-default);
    background: var(--bg-canvas);
    color: var(--text-secondary);
    font-size: 11px;
    font-weight: 600;
  }

  .mini-btn:hover,
  .live-btn:hover,
  .prog-hw-btn:hover {
    border-color: var(--border-strong);
    color: var(--text-primary);
  }

  .mini-btn.active {
    background: var(--nord-red);
    border-color: var(--nord-red-bright);
    color: #fff;
  }

  .live-btn.active {
    background: #d97706;
    border-color: #f59e0b;
    color: #fff;
  }

  .prog-hw-btn {
    flex: 1;
    min-width: 48px;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 4px 6px;
    border-radius: 5px;
    border: 1px solid var(--border-default);
    background: var(--bg-canvas);
    color: var(--text-primary);
    font-size: 12px;
    font-weight: 700;
    line-height: 1.1;
  }

  .prog-hw-btn .sub-code {
    font-size: 9px;
    color: var(--text-muted);
    margin-top: 2px;
  }

  .prog-hw-btn.active {
    background: color-mix(in srgb, var(--nord-red) 28%, var(--bg-elevated));
    border-color: var(--nord-red-bright);
  }

  .prog-hw-btn.active .sub-code {
    color: var(--oled-amber);
  }

  .mixer-channels {
    display: grid;
    grid-template-columns: 1fr 1fr 0.85fr;
    gap: 10px;
  }

  .channel {
    background: var(--bg-canvas);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    padding: 10px 8px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
  }

  .channel.master {
    justify-content: space-evenly;
  }

  .ch-title {
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: var(--text-muted);
  }

  .ped-pair {
    display: flex;
    gap: 4px;
  }

  .split-controls {
    display: flex;
    flex-wrap: wrap;
    gap: 14px;
    margin-bottom: 12px;
  }
</style>
