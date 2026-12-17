<script lang="ts">
  import { formatMidiNote } from '../../protocol/midi-codec';
  import { SPLIT_POINT_LABELS, SPLIT_POINT_MIDI_NOTES } from '../../schema';
  import { pianoStore, syncCoordinator } from '../../state/app.svelte';

  // Full 88-key Kawai RH keybed: A0 (MIDI 21) .. C8 (MIDI 108)
  const FIRST_NOTE = 21;
  const LAST_NOTE = 108;
  const BLACK_OFFSETS = new Set([1, 3, 6, 8, 10]);

  interface KeyGeom {
    note: number;
    isBlack: boolean;
    x: number;
    w: number;
    label: string;
  }

  const WHITE_W = 16;
  const BLACK_W = 10;

  const keys: KeyGeom[] = (() => {
    const list: KeyGeom[] = [];
    let whiteIdx = 0;
    for (let note = FIRST_NOTE; note <= LAST_NOTE; note++) {
      const isBlack = BLACK_OFFSETS.has(note % 12);
      if (!isBlack) {
        list.push({
          note,
          isBlack: false,
          x: whiteIdx * WHITE_W,
          w: WHITE_W,
          label: formatMidiNote(note),
        });
        whiteIdx++;
      } else {
        list.push({
          note,
          isBlack: true,
          x: whiteIdx * WHITE_W - BLACK_W / 2,
          w: BLACK_W,
          label: formatMidiNote(note),
        });
      }
    }
    return list;
  })();

  const TOTAL_W = 52 * WHITE_W; // 52 white keys = 832 px
  const whiteKeys = keys.filter((k) => !k.isBlack);
  const blackKeys = keys.filter((k) => k.isBlack);

  const splitMode = $derived(pianoStore.getNumber('global.kbdSplit')); // 0=Off, 1=PNO|SYNT, 2=SYNT|PNO
  const splitPosIdx = $derived(pianoStore.getNumber('global.splitPos'));
  const splitWidthIdx = $derived(pianoStore.getNumber('global.splitWidth'));
  const splitNote = $derived(SPLIT_POINT_MIDI_NOTES[splitPosIdx] ?? 60);
  const halfWidthSemis = $derived(splitWidthIdx === 0 ? 0 : splitWidthIdx === 1 ? 6 : 12);
  const pianoOn = $derived(pianoStore.getNumber('piano.enable') === 1);
  const synthOn = $derived(pianoStore.getNumber('synth.enable') === 1);

  const splitKeyX = $derived.by(() => {
    const found = keys.find((k) => k.note === splitNote);
    return found ? found.x : TOTAL_W / 2;
  });

  const fadeLeftX = $derived.by(() => {
    const target = Math.max(FIRST_NOTE, splitNote - halfWidthSemis);
    const found = keys.find((k) => k.note === target);
    return found ? found.x : splitKeyX;
  });

  const fadeRightX = $derived.by(() => {
    const target = Math.min(LAST_NOTE, splitNote + halfWidthSemis);
    const found = keys.find((k) => k.note === target);
    return found ? found.x + found.w : splitKeyX;
  });

  const ledColor = $derived(
    splitWidthIdx === 0 ? '#22c55e' : splitWidthIdx === 1 ? '#eab308' : '#ef4444',
  );

  let pressedNote = $state<number | null>(null);

  function pressKey(note: number) {
    pressedNote = note;
    syncCoordinator.playNoteOn(note, 96);
  }

  function releaseKey(note: number) {
    if (pressedNote === note) pressedNote = null;
    syncCoordinator.playNoteOff(note);
  }

  function zoneColorForNote(note: number): 'piano' | 'synth' | 'both' | 'none' {
    if (splitMode === 0) {
      if (pianoOn && synthOn) return 'both';
      if (pianoOn) return 'piano';
      if (synthOn) return 'synth';
      return 'none';
    }
    const lowerIsPiano = splitMode === 1;
    const inFade = halfWidthSemis > 0 && Math.abs(note - splitNote) <= halfWidthSemis;
    if (inFade && pianoOn && synthOn) return 'both';
    const isLower = note < splitNote;
    if (isLower) {
      return lowerIsPiano ? (pianoOn ? 'piano' : 'none') : synthOn ? 'synth' : 'none';
    }
    return lowerIsPiano ? (synthOn ? 'synth' : 'none') : pianoOn ? 'piano' : 'none';
  }
</script>

<div class="kbd-container">
  <div class="kbd-legend">
    <span class="legend-item">
      <span class="dot pno"></span> Piano {pianoOn ? 'ON' : 'OFF'}
    </span>
    <span class="legend-item">
      <span class="dot syn"></span> Sample Synth {synthOn ? 'ON' : 'OFF'}
    </span>
    {#if splitMode > 0}
      <span class="legend-item mono">
        <span class="dot" style="background: {ledColor}; box-shadow: 0 0 6px {ledColor};"></span>
        Split {SPLIT_POINT_LABELS[splitPosIdx]} · Width {splitWidthIdx === 0 ? '1' : splitWidthIdx === 1 ? '6' : '12'}
      </span>
    {/if}
    <span class="legend-hint">Click any key to audition MIDI Note</span>
  </div>

  <svg
    viewBox="0 0 {TOTAL_W} 96"
    class="kbd-svg"
    role="group"
    aria-label="Nord Grand 88-key Kawai keybed"
  >
    <!-- Zone Ribbon Above Keys -->
    {#if splitMode === 0}
      {#if pianoOn}
        <rect x="0" y="4" width={TOTAL_W} height="6" rx="2" fill="rgba(245, 158, 11, 0.8)" />
      {/if}
      {#if synthOn}
        <rect x="0" y="12" width={TOTAL_W} height="6" rx="2" fill="rgba(56, 189, 248, 0.8)" />
      {/if}
    {:else}
      {@const leftColor = splitMode === 1 ? 'rgba(245, 158, 11, 0.85)' : 'rgba(56, 189, 248, 0.85)'}
      {@const rightColor = splitMode === 1 ? 'rgba(56, 189, 248, 0.85)' : 'rgba(245, 158, 11, 0.85)'}
      <rect x="0" y="6" width={splitKeyX} height="10" rx="2" fill={leftColor} />
      <rect x={splitKeyX} y="6" width={TOTAL_W - splitKeyX} height="10" rx="2" fill={rightColor} />
      {#if halfWidthSemis > 0}
        <rect
          x={fadeLeftX}
          y="6"
          width={Math.max(4, fadeRightX - fadeLeftX)}
          height="10"
          fill="rgba(255, 255, 255, 0.22)"
          stroke={ledColor}
          stroke-width="1"
        />
      {/if}
      <!-- Nord Split LED above split point -->
      <circle cx={splitKeyX} cy="11" r="4.5" fill={ledColor} />
    {/if}

    <!-- 7 Split Point Ticks (C3..C6) clickable when split active -->
    {#each SPLIT_POINT_MIDI_NOTES as spNote, idx (spNote)}
      {@const k = keys.find((item) => item.note === spNote)}
      {#if k}
        <g
          class="split-marker"
          onclick={() => syncCoordinator.setParam('global.splitPos', idx)}
          role="button"
          tabindex="0"
          onkeydown={(e) => e.key === 'Enter' && syncCoordinator.setParam('global.splitPos', idx)}
        >
          <circle
            cx={k.x}
            cy="24"
            r={splitMode > 0 && splitPosIdx === idx ? 3.5 : 2}
            fill={splitMode > 0 && splitPosIdx === idx ? ledColor : '#47516a'}
          />
        </g>
      {/if}
    {/each}

    <!-- White Keys -->
    {#each whiteKeys as k (k.note)}
      {@const active = pianoStore.activeNotes.has(k.note)}
      {@const zone = zoneColorForNote(k.note)}
      <rect
        x={k.x + 0.5}
        y="30"
        width={k.w - 1}
        height="62"
        rx="2"
        role="button"
        tabindex="-1"
        aria-label={`Play ${k.label}`}
        class="white-key {zone}"
        class:active
        onpointerdown={() => pressKey(k.note)}
        onpointerup={() => releaseKey(k.note)}
        onpointerleave={() => pressedNote === k.note && releaseKey(k.note)}
      >
        <title>{k.label}</title>
      </rect>
      {#if k.note % 12 === 0}
        <text x={k.x + k.w / 2} y="87" text-anchor="middle" class="octave-lbl">{k.label}</text>
      {/if}
    {/each}

    <!-- Black Keys -->
    {#each blackKeys as k (k.note)}
      {@const active = pianoStore.activeNotes.has(k.note)}
      <rect
        x={k.x}
        y="30"
        width={k.w}
        height="38"
        rx="1.5"
        role="button"
        tabindex="-1"
        aria-label={`Play ${k.label}`}
        class="black-key"
        class:active
        onpointerdown={() => pressKey(k.note)}
        onpointerup={() => releaseKey(k.note)}
        onpointerleave={() => pressedNote === k.note && releaseKey(k.note)}
      >
        <title>{k.label}</title>
      </rect>
    {/each}
  </svg>
</div>

<style>
  .kbd-container {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .kbd-legend {
    display: flex;
    align-items: center;
    gap: 14px;
    flex-wrap: wrap;
    font-size: 11px;
    color: var(--text-secondary);
  }

  .legend-item {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }

  .legend-hint {
    margin-left: auto;
    font-size: 10.5px;
    color: var(--text-muted);
  }

  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }

  .dot.pno {
    background: var(--accent-piano);
  }

  .dot.syn {
    background: var(--accent-synth);
  }

  .kbd-svg {
    width: 100%;
    height: auto;
    display: block;
    user-select: none;
    background: var(--bg-canvas);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    padding: 4px;
  }

  .white-key {
    fill: #e8ecf4;
    stroke: #1f2430;
    stroke-width: 0.7;
    cursor: pointer;
    transition: fill 0.07s ease;
  }

  .white-key.piano {
    fill: #f6efe2;
  }

  .white-key.synth {
    fill: #e4f2fb;
  }

  .white-key.both {
    fill: #edf1f8;
  }

  .white-key:hover {
    fill: #fde68a;
  }

  .white-key.active {
    fill: #ef4444;
  }

  .black-key {
    fill: #1b202b;
    stroke: #090b10;
    stroke-width: 0.8;
    cursor: pointer;
    transition: fill 0.07s ease;
  }

  .black-key:hover {
    fill: #374151;
  }

  .black-key.active {
    fill: #f87171;
  }

  .octave-lbl {
    font-size: 7.5px;
    fill: #64748b;
    font-family: var(--font-mono);
    pointer-events: none;
  }

  .split-marker {
    cursor: pointer;
  }
</style>
