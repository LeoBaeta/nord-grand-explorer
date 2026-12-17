<script lang="ts">
  interface Props {
    touchMode: number; // 0 = Light, 1 = Normal, 2 = Heavy
    onchange: (mode: number) => void;
  }

  let { touchMode, onchange }: Props = $props();

  const W = 210;
  const H = 104;
  const P = 14;

  function curveFor(mode: number): string {
    const pts: string[] = [];
    const gamma = mode === 0 ? 0.58 : mode === 1 ? 1.0 : 1.72;
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const yNorm = Math.pow(t, gamma);
      const x = P + t * (W - P * 2);
      const y = H - P - yNorm * (H - P * 2);
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }

  const curves = [
    { id: 0, label: 'Light', path: curveFor(0) },
    { id: 1, label: 'Normal', path: curveFor(1) },
    { id: 2, label: 'Heavy', path: curveFor(2) },
  ];
</script>

<div class="vel-wrap">
  <svg viewBox="0 0 {W} {H}" class="vel-svg" role="img" aria-label="Piano KBD Touch velocity curve">
    <line x1={P} y1={H - P} x2={W - P} y2={H - P} class="axis" />
    <line x1={P} y1={P} x2={P} y2={H - P} class="axis" />
    {#each curves as c (c.id)}
      <path
        d={c.path}
        role="button"
        tabindex="0"
        aria-label={`KBD Touch ${c.label}`}
        class="vel-curve"
        class:active={touchMode === c.id}
        onclick={() => onchange(c.id)}
        onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && onchange(c.id)}
      />
    {/each}
    <text x={W - P} y={H - 3} text-anchor="end" class="lbl">KEY FORCE →</text>
    <text x={P + 3} y={P + 7} class="lbl">DYNAMICS</text>
  </svg>
</div>

<style>
  .vel-svg {
    width: 100%;
    height: auto;
    display: block;
    background: var(--bg-canvas);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
  }

  .axis {
    stroke: var(--border-default);
    stroke-width: 1;
  }

  .vel-curve {
    fill: none;
    stroke: rgba(148, 163, 184, 0.28);
    stroke-width: 1.8;
    cursor: pointer;
    transition: stroke 0.14s ease, stroke-width 0.14s ease;
  }

  .vel-curve:hover {
    stroke: rgba(245, 158, 11, 0.65);
  }

  .vel-curve.active {
    stroke: var(--accent-piano);
    stroke-width: 2.8;
  }

  .lbl {
    font-size: 8px;
    fill: var(--text-muted);
    font-family: var(--font-mono);
  }
</style>
