<script lang="ts">
  import { ccToEqDb, ccToMidFreqHz, eqDbToCc, midFreqHzToCc } from '../../schema';

  interface Props {
    enabled: boolean;
    bass: number;
    mid: number;
    midFreq: number;
    treble: number;
    onchangeBass: (v: number) => void;
    onchangeMid: (v: number) => void;
    onchangeMidFreq: (v: number) => void;
    onchangeTreble: (v: number) => void;
    ongesturestart?: () => void;
    ongestureend?: () => void;
  }

  let {
    enabled,
    bass,
    mid,
    midFreq,
    treble,
    onchangeBass,
    onchangeMid,
    onchangeMidFreq,
    onchangeTreble,
    ongesturestart,
    ongestureend,
  }: Props = $props();

  const W = 420;
  const H = 144;
  const PAD_X = 24;
  const PAD_Y = 18;
  const MIN_HZ = 40;
  const MAX_HZ = 16000;

  function hzToX(hz: number): number {
    const norm = Math.log(hz / MIN_HZ) / Math.log(MAX_HZ / MIN_HZ);
    return PAD_X + norm * (W - PAD_X * 2);
  }

  function xToHz(x: number): number {
    const norm = Math.max(0, Math.min(1, (x - PAD_X) / (W - PAD_X * 2)));
    return MIN_HZ * Math.pow(MAX_HZ / MIN_HZ, norm);
  }

  function dbToY(db: number): number {
    const norm = (15 - db) / 30; // +15 at top, -15 at bottom
    return PAD_Y + norm * (H - PAD_Y * 2);
  }

  function yToDb(y: number): number {
    const norm = Math.max(0, Math.min(1, (y - PAD_Y) / (H - PAD_Y * 2)));
    return 15 - norm * 30;
  }

  const bassDb = $derived(ccToEqDb(bass));
  const midDb = $derived(ccToEqDb(mid));
  const midHz = $derived(ccToMidFreqHz(midFreq));
  const trebleDb = $derived(ccToEqDb(treble));

  // Evaluate combined 3-band EQ response (100 Hz shelf, parametric mid bell, 4 kHz shelf)
  const curvePath = $derived.by(() => {
    const pts: string[] = [];
    const steps = 84;
    for (let i = 0; i <= steps; i++) {
      const norm = i / steps;
      const hz = MIN_HZ * Math.pow(MAX_HZ / MIN_HZ, norm);
      // Low shelf at 100 Hz
      const lowWeight = 1 / (1 + Math.pow(hz / 140, 2));
      // Bell centered at midHz (Q ~ 1.1)
      const octDist = Math.log2(hz / midHz);
      const midWeight = Math.exp(-0.5 * Math.pow(octDist / 0.72, 2));
      // High shelf at 4 kHz
      const highWeight = 1 / (1 + Math.pow(3400 / hz, 2));

      const totalDb = Math.max(
        -15,
        Math.min(15, bassDb * lowWeight + midDb * midWeight + trebleDb * highWeight),
      );
      const x = hzToX(hz);
      const y = dbToY(totalDb);
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  });

  const bassX = hzToX(100);
  const trebleX = hzToX(4000);
  const midX = $derived(hzToX(midHz));
  const zeroY = dbToY(0);

  const fillPath = $derived(`${curvePath} L ${hzToX(MAX_HZ).toFixed(1)} ${zeroY.toFixed(1)} L ${hzToX(MIN_HZ).toFixed(1)} ${zeroY.toFixed(1)} Z`);

  let dragging = $state<'bass' | 'mid' | 'treble' | null>(null);
  let svgEl: SVGSVGElement | undefined;

  function startDrag(band: 'bass' | 'mid' | 'treble', e: PointerEvent) {
    e.preventDefault();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    dragging = band;
    ongesturestart?.();
  }

  function onMove(e: PointerEvent) {
    if (!dragging || !svgEl) return;
    const rect = svgEl.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    const y = ((e.clientY - rect.top) / rect.height) * H;
    const db = yToDb(y);
    const nextGain = eqDbToCc(db);

    if (dragging === 'bass') {
      if (nextGain !== bass) onchangeBass(nextGain);
    } else if (dragging === 'treble') {
      if (nextGain !== treble) onchangeTreble(nextGain);
    } else if (dragging === 'mid') {
      if (nextGain !== mid) onchangeMid(nextGain);
      const nextFreq = midFreqHzToCc(xToHz(x));
      if (nextFreq !== midFreq) onchangeMidFreq(nextFreq);
    }
  }

  function endDrag() {
    if (!dragging) return;
    dragging = null;
    ongestureend?.();
  }
</script>

<svg
  bind:this={svgEl}
  viewBox="0 0 {W} {H}"
  class="eq-svg"
  class:bypass={!enabled}
  onpointermove={onMove}
  onpointerup={endDrag}
  onpointercancel={endDrag}
  role="img"
  aria-label="Nord Grand 3-Band Equalizer frequency response"
>
  <!-- Horizontal dB Grid -->
  <line x1={PAD_X} y1={dbToY(15)} x2={W - PAD_X} y2={dbToY(15)} class="grid-line" />
  <line x1={PAD_X} y1={zeroY} x2={W - PAD_X} y2={zeroY} class="zero-line" />
  <line x1={PAD_X} y1={dbToY(-15)} x2={W - PAD_X} y2={dbToY(-15)} class="grid-line" />

  <!-- Frequency Guides -->
  {#each [100, 500, 1000, 4000, 8000] as hz (hz)}
    <line x1={hzToX(hz)} y1={PAD_Y} x2={hzToX(hz)} y2={H - PAD_Y} class="grid-line" />
    <text x={hzToX(hz)} y={H - 4} text-anchor="middle" class="freq-lbl">
      {hz >= 1000 ? `${hz / 1000}k` : hz}
    </text>
  {/each}

  <text x="6" y={PAD_Y + 4} class="db-lbl">+15</text>
  <text x="8" y={zeroY + 3} class="db-lbl">0</text>
  <text x="6" y={H - PAD_Y + 3} class="db-lbl">-15</text>

  <!-- Response Curve -->
  <path d={fillPath} class="eq-fill" />
  <path d={curvePath} class="eq-stroke" />

  <!-- Draggable Band Handles -->
  <circle
    cx={bassX}
    cy={dbToY(bassDb)}
    r="6.5"
    role="slider"
    tabindex="0"
    aria-label="EQ Bass Gain"
    aria-valuemin={0}
    aria-valuemax={127}
    aria-valuenow={bass}
    class="band-dot"
    class:dragging={dragging === 'bass'}
    onpointerdown={(e) => startDrag('bass', e)}
  >
    <title>Bass (100 Hz): {bassDb.toFixed(1)} dB</title>
  </circle>
  <circle
    cx={midX}
    cy={dbToY(midDb)}
    r="7"
    role="slider"
    tabindex="0"
    aria-label="EQ Mid Frequency and Gain"
    aria-valuemin={0}
    aria-valuemax={127}
    aria-valuenow={mid}
    class="band-dot mid"
    class:dragging={dragging === 'mid'}
    onpointerdown={(e) => startDrag('mid', e)}
  >
    <title>Mid ({Math.round(midHz)} Hz): {midDb.toFixed(1)} dB — Drag X/Y</title>
  </circle>
  <circle
    cx={trebleX}
    cy={dbToY(trebleDb)}
    r="6.5"
    role="slider"
    tabindex="0"
    aria-label="EQ Treble Gain"
    aria-valuemin={0}
    aria-valuemax={127}
    aria-valuenow={treble}
    class="band-dot"
    class:dragging={dragging === 'treble'}
    onpointerdown={(e) => startDrag('treble', e)}
  >
    <title>Treble (4 kHz): {trebleDb.toFixed(1)} dB</title>
  </circle>
</svg>

<style>
  .eq-svg {
    width: 100%;
    height: auto;
    display: block;
    background: var(--bg-canvas);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    user-select: none;
    touch-action: none;
    transition: opacity 0.15s ease;
  }

  .eq-svg.bypass {
    opacity: 0.45;
  }

  .grid-line {
    stroke: rgba(148, 163, 184, 0.12);
    stroke-width: 1;
  }

  .zero-line {
    stroke: rgba(148, 163, 184, 0.35);
    stroke-dasharray: 3 3;
    stroke-width: 1;
  }

  .freq-lbl,
  .db-lbl {
    font-size: 8.5px;
    fill: var(--text-muted);
    font-family: var(--font-mono);
  }

  .eq-fill {
    fill: rgba(168, 85, 247, 0.18);
  }

  .eq-stroke {
    fill: none;
    stroke: var(--accent-effects);
    stroke-width: 2.4;
  }

  .band-dot {
    fill: var(--bg-elevated);
    stroke: var(--accent-effects);
    stroke-width: 2.2;
    cursor: ns-resize;
  }

  .band-dot.mid {
    stroke: #fbbf24;
    cursor: move;
  }

  .band-dot:hover,
  .band-dot.dragging {
    fill: var(--accent-effects);
  }

  .band-dot.mid:hover,
  .band-dot.mid.dragging {
    fill: #fbbf24;
  }
</style>
