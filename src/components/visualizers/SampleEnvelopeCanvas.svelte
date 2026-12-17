<script lang="ts">
  import { formatSampleAttack, formatSampleDecayRelease } from '../../schema';

  interface Props {
    attack: number;
    decayRelease: number;
    onchangeAttack: (v: number) => void;
    onchangeDecayRelease: (v: number) => void;
    ongesturestart?: () => void;
    ongestureend?: () => void;
  }

  let {
    attack,
    decayRelease,
    onchangeAttack,
    onchangeDecayRelease,
    ongesturestart,
    ongestureend,
  }: Props = $props();

  const W = 380;
  const H = 136;
  const PAD_L = 18;
  const PAD_R = 18;
  const TOP_Y = 22;
  const BOT_Y = 114;

  // Attack peak X: PAD_L .. 140
  const ax = $derived(PAD_L + (attack / 127) * 124);

  // Nord Decay/Release model (Manual p. 13):
  // 0..61 => decaying envelope (no full sustain hold)
  // 62..66 => full Sustain hold, immediate release
  // 67..127 => Sustain hold + increasing Release tail
  const isDecayMode = $derived(decayRelease < 62);
  const isSustainMode = $derived(decayRelease >= 62 && decayRelease <= 66);

  const holdEndX = 248;

  const endX = $derived.by(() => {
    if (isDecayMode) {
      // Decay from ax towards holdEndX (shorter at 0, longer near 61)
      const norm = decayRelease / 61;
      return ax + 24 + norm * (holdEndX - ax);
    }
    if (isSustainMode) {
      return holdEndX + 12;
    }
    const relNorm = (decayRelease - 66) / 61;
    return holdEndX + 12 + relNorm * (W - PAD_R - holdEndX - 12);
  });

  const curvePath = $derived.by(() => {
    if (isDecayMode) {
      return `M ${PAD_L} ${BOT_Y} L ${ax.toFixed(1)} ${TOP_Y} Q ${((ax + endX) * 0.45).toFixed(1)} ${(BOT_Y - 12).toFixed(1)} ${endX.toFixed(1)} ${BOT_Y}`;
    }
    return `M ${PAD_L} ${BOT_Y} L ${ax.toFixed(1)} ${TOP_Y} L ${holdEndX} ${TOP_Y} Q ${((holdEndX + endX) * 0.48).toFixed(1)} ${(BOT_Y - 14).toFixed(1)} ${endX.toFixed(1)} ${BOT_Y}`;
  });

  const fillPath = $derived(`${curvePath} L ${PAD_L} ${BOT_Y} Z`);

  let dragging = $state<'attack' | 'dr' | null>(null);
  let svgEl: SVGSVGElement | undefined;

  function toSvgX(clientX: number): number {
    if (!svgEl) return 0;
    const rect = svgEl.getBoundingClientRect();
    return ((clientX - rect.left) / rect.width) * W;
  }

  function startDrag(handle: 'attack' | 'dr', e: PointerEvent) {
    e.preventDefault();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    dragging = handle;
    ongesturestart?.();
  }

  function onMove(e: PointerEvent) {
    if (!dragging) return;
    const x = toSvgX(e.clientX);
    if (dragging === 'attack') {
      const next = Math.max(0, Math.min(127, Math.round(((x - PAD_L) / 124) * 127)));
      if (next !== attack) onchangeAttack(next);
    } else {
      // Map x across [ax+24 .. W-PAD_R] smoothly to 0..127 with center detent at holdEndX
      const minX = ax + 20;
      const maxX = W - PAD_R;
      if (x <= holdEndX) {
        const norm = Math.max(0, Math.min(1, (x - minX) / Math.max(20, holdEndX - minX)));
        const next = Math.round(norm * 64);
        if (next !== decayRelease) onchangeDecayRelease(next);
      } else {
        const norm = Math.max(0, Math.min(1, (x - holdEndX) / Math.max(20, maxX - holdEndX)));
        const next = Math.round(64 + norm * 63);
        if (next !== decayRelease) onchangeDecayRelease(next);
      }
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
  class="env-svg"
  onpointermove={onMove}
  onpointerup={endDrag}
  onpointercancel={endDrag}
  role="img"
  aria-label="Sample Synth Attack and Decay/Release envelope"
>
  <!-- Grid & Key-Off marker -->
  <line x1={PAD_L} y1={BOT_Y} x2={W - PAD_R} y2={BOT_Y} class="axis" />
  <line x1={holdEndX} y1={TOP_Y - 6} x2={holdEndX} y2={BOT_Y} class="keyoff-line" />
  <text x={holdEndX} y="12" text-anchor="middle" class="keyoff-lbl">KEY OFF / SUSTAIN</text>

  <!-- Filled Envelope -->
  <path d={fillPath} class="env-fill" />
  <path d={curvePath} class="env-stroke" />

  <!-- Attack Drag Handle -->
  <circle
    cx={ax}
    cy={TOP_Y}
    r="6.5"
    role="slider"
    tabindex="0"
    aria-label="Sample Synth Attack"
    aria-valuemin={0}
    aria-valuemax={127}
    aria-valuenow={attack}
    class="handle"
    class:dragging={dragging === 'attack'}
    onpointerdown={(e) => startDrag('attack', e)}
  />

  <!-- Decay/Release Drag Handle -->
  <circle
    cx={endX}
    cy={BOT_Y}
    r="6.5"
    role="slider"
    tabindex="0"
    aria-label="Sample Synth Decay or Release"
    aria-valuemin={0}
    aria-valuemax={127}
    aria-valuenow={decayRelease}
    class="handle"
    class:dragging={dragging === 'dr'}
    onpointerdown={(e) => startDrag('dr', e)}
  />

  <!-- Readout Badges -->
  <text x={PAD_L} y={H - 4} class="readout">ATK: {formatSampleAttack(attack)}</text>
  <text x={W - PAD_R} y={H - 4} text-anchor="end" class="readout">
    DEC/REL: {formatSampleDecayRelease(decayRelease)}
  </text>
</svg>

<style>
  .env-svg {
    width: 100%;
    height: auto;
    display: block;
    background: var(--bg-canvas);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    user-select: none;
    touch-action: none;
  }

  .axis {
    stroke: var(--border-default);
    stroke-width: 1;
  }

  .keyoff-line {
    stroke: rgba(148, 163, 184, 0.35);
    stroke-dasharray: 3 3;
    stroke-width: 1;
  }

  .keyoff-lbl {
    font-size: 8.5px;
    fill: var(--text-muted);
    font-family: var(--font-mono);
    letter-spacing: 0.05em;
  }

  .env-fill {
    fill: rgba(56, 189, 248, 0.16);
  }

  .env-stroke {
    fill: none;
    stroke: var(--accent-synth);
    stroke-width: 2.3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .handle {
    fill: var(--bg-elevated);
    stroke: var(--accent-synth);
    stroke-width: 2.2;
    cursor: ew-resize;
  }

  .handle:hover,
  .handle.dragging {
    fill: var(--accent-synth);
  }

  .readout {
    font-size: 9.5px;
    fill: var(--text-secondary);
    font-family: var(--font-mono);
  }
</style>
