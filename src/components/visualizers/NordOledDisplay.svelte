<script lang="ts">
  import { SPLIT_POINT_LABELS, SPLIT_WIDTH_LABELS } from '../../schema';
  import { pianoStore } from '../../state/app.svelte';

  const pianoOn = $derived(pianoStore.getNumber('piano.enable') === 1);
  const synthOn = $derived(pianoStore.getNumber('synth.enable') === 1);
  const splitMode = $derived(pianoStore.getNumber('global.kbdSplit'));
  const splitPos = $derived(SPLIT_POINT_LABELS[pianoStore.getNumber('global.splitPos')] ?? 'C4');
  const splitWidthIdx = $derived(pianoStore.getNumber('global.splitWidth'));
  const splitLabel = $derived(
    splitMode === 1
      ? `PNO|SYNT @ ${splitPos}`
      : splitMode === 2
        ? `SYNT|PNO @ ${splitPos}`
        : 'FULL LAYER',
  );
  const sampleNum = $derived(pianoStore.getNumber('sel.sampleNumber'));
</script>

<div class="oled-bezel">
  <div class="oled-screen mono">
    <div class="oled-top">
      <div class="oled-slot-row">
        <span class="oled-slot">{pianoStore.currentSlotLabel}</span>
        {#if pianoStore.edited}
          <span class="oled-edit" title="Program edited">E</span>
        {/if}
      </div>
      <span class="oled-split" class:active={splitMode > 0}>
        {#if splitMode > 0}
          <span
            class="split-led"
            class:w1={splitWidthIdx === 0}
            class:w6={splitWidthIdx === 1}
            class:w12={splitWidthIdx === 2}
            title={`Split Width: ${SPLIT_WIDTH_LABELS[splitWidthIdx]}`}
          ></span>
        {/if}
        {splitLabel}
      </span>
    </div>

    <div class="oled-title">{pianoStore.programTitle}</div>

    <div class="oled-divider"></div>

    <div class="oled-engines">
      <div class="oled-row" class:dim={!pianoOn}>
        <span class="eng-icon piano">PNO</span>
        <span class="eng-name">{pianoStore.activePianoName}</span>
        <span class="eng-size">{pianoStore.activePianoSize}</span>
      </div>
      <div class="oled-row" class:dim={!synthOn}>
        <span class="eng-icon synth">{String(sampleNum).padStart(3, '0')}</span>
        <span class="eng-name">{pianoStore.activeSampleName}</span>
        <span class="eng-size">{synthOn ? 'ON' : 'OFF'}</span>
      </div>
    </div>
  </div>
</div>

<style>
  .oled-bezel {
    background: #0b0c10;
    border: 2px solid #2a2f3d;
    border-top-color: #3c4355;
    border-radius: 10px;
    padding: 5px;
    box-shadow:
      inset 0 2px 10px rgba(0, 0, 0, 0.8),
      0 2px 12px rgba(0, 0, 0, 0.45);
  }

  .oled-screen {
    background: radial-gradient(ellipse at 50% 0%, #151923 0%, #07090e 85%);
    border: 1px solid rgba(251, 191, 36, 0.18);
    border-radius: 6px;
    padding: 10px 14px;
    color: #fde68a;
    display: flex;
    flex-direction: column;
    gap: 6px;
    text-shadow: 0 0 8px rgba(251, 191, 36, 0.28);
  }

  .oled-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .oled-slot-row {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .oled-slot {
    font-size: 16px;
    font-weight: 800;
    letter-spacing: 0.04em;
    color: #fbbf24;
  }

  .oled-edit {
    font-size: 11px;
    font-weight: 800;
    padding: 0 5px;
    border-radius: 3px;
    background: #fbbf24;
    color: #07090e;
    text-shadow: none;
  }

  .oled-split {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 10.5px;
    color: rgba(253, 230, 138, 0.55);
    letter-spacing: 0.05em;
  }

  .oled-split.active {
    color: #fde68a;
  }

  .split-led {
    width: 7px;
    height: 7px;
    border-radius: 50%;
  }

  .split-led.w1 {
    background: #22c55e;
    box-shadow: 0 0 6px #22c55e;
  }

  .split-led.w6 {
    background: #eab308;
    box-shadow: 0 0 6px #eab308;
  }

  .split-led.w12 {
    background: #ef4444;
    box-shadow: 0 0 6px #ef4444;
  }

  .oled-title {
    font-size: 18px;
    font-weight: 700;
    color: #fef3c7;
    letter-spacing: 0.01em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .oled-divider {
    height: 1px;
    background: linear-gradient(90deg, rgba(251, 191, 36, 0.3), rgba(251, 191, 36, 0.06));
  }

  .oled-engines {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .oled-row {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
  }

  .oled-row.dim {
    opacity: 0.35;
  }

  .eng-icon {
    font-size: 10px;
    font-weight: 700;
    padding: 1px 5px;
    border-radius: 3px;
    min-width: 34px;
    text-align: center;
  }

  .eng-icon.piano {
    background: rgba(245, 158, 11, 0.22);
    color: #fbbf24;
  }

  .eng-icon.synth {
    background: rgba(56, 189, 248, 0.2);
    color: #7dd3fc;
  }

  .eng-name {
    flex: 1;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    color: #fef3c7;
  }

  .eng-size {
    font-size: 10px;
    color: rgba(253, 230, 138, 0.7);
  }
</style>
