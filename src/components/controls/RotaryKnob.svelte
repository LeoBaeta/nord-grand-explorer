<script lang="ts">
  interface Props {
    label: string;
    value: number;
    min: number;
    max: number;
    defaultValue?: number;
    displayValue?: string;
    bipolar?: boolean;
    size?: 'sm' | 'md' | 'lg';
    diffed?: boolean;
    locked?: boolean;
    highlighted?: boolean;
    disabled?: boolean;
    onchange: (value: number) => void;
    ongesturestart?: () => void;
    ongestureend?: () => void;
    ontogglelock?: () => void;
  }

  let {
    label,
    value,
    min,
    max,
    defaultValue = min,
    displayValue,
    bipolar = false,
    size = 'md',
    diffed = false,
    locked = false,
    highlighted = false,
    disabled = false,
    onchange,
    ongesturestart,
    ongestureend,
    ontogglelock,
  }: Props = $props();

  const START_ANGLE = -135;
  const END_ANGLE = 135;
  const SWEEP = END_ANGLE - START_ANGLE;

  const pxSize = $derived(size === 'sm' ? 40 : size === 'lg' ? 60 : 48);
  const norm = $derived(max > min ? Math.max(0, Math.min(1, (value - min) / (max - min))) : 0);
  const angle = $derived(START_ANGLE + norm * SWEEP);
  const centerNorm = $derived(bipolar ? 0.5 : 0);

  function polarToCartesian(cx: number, cy: number, r: number, deg: number) {
    const rad = ((deg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
    if (Math.abs(endDeg - startDeg) < 0.5) return '';
    const s = Math.min(startDeg, endDeg);
    const e = Math.max(startDeg, endDeg);
    const start = polarToCartesian(cx, cy, r, e);
    const end = polarToCartesian(cx, cy, r, s);
    const largeArc = e - s <= 180 ? '0' : '1';
    return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
  }

  const trackPath = $derived(describeArc(30, 30, 23, START_ANGLE, END_ANGLE));
  const valuePath = $derived(
    describeArc(30, 30, 23, START_ANGLE + centerNorm * SWEEP, angle),
  );
  const dotPos = $derived(polarToCartesian(30, 30, 14, angle));

  let dragging = $state(false);
  let dragStartY = 0;
  let dragStartVal = 0;

  function clamp(v: number): number {
    return Math.max(min, Math.min(max, Math.round(v)));
  }

  function onPointerDown(e: PointerEvent) {
    if (disabled || e.button !== 0) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragging = true;
    dragStartY = e.clientY;
    dragStartVal = value;
    ongesturestart?.();
  }

  function onPointerMove(e: PointerEvent) {
    if (!dragging) return;
    const dy = dragStartY - e.clientY;
    const range = max - min;
    const sensitivity = e.shiftKey ? 550 : 150;
    const delta = (dy / sensitivity) * range;
    const next = clamp(dragStartVal + delta);
    if (next !== value) onchange(next);
  }

  function onPointerUp(e: PointerEvent) {
    if (!dragging) return;
    dragging = false;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    ongestureend?.();
  }

  function onWheel(e: WheelEvent) {
    if (disabled) return;
    e.preventDefault();
    const step = e.shiftKey ? 1 : Math.max(1, Math.round((max - min) / 64));
    const dir = e.deltaY < 0 ? 1 : -1;
    const next = clamp(value + dir * step);
    if (next !== value) onchange(next);
  }

  function onKeyDown(e: KeyboardEvent) {
    if (disabled) return;
    const step = e.shiftKey ? 10 : 1;
    let next = value;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') next = clamp(value + step);
    else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') next = clamp(value - step);
    else if (e.key === 'Home') next = min;
    else if (e.key === 'End') next = max;
    else if (e.key === 'Backspace' || e.key === 'Delete') next = defaultValue;
    else return;
    e.preventDefault();
    if (next !== value) onchange(next);
  }

  function onDblClick() {
    if (disabled) return;
    if (defaultValue !== value) onchange(defaultValue);
  }

  function onContextMenu(e: MouseEvent) {
    if (!ontogglelock) return;
    e.preventDefault();
    ontogglelock();
  }
</script>

<div
  class="knob-wrap"
  class:param-highlight={highlighted}
  class:disabled
  title={`${label}: ${displayValue ?? value} (Drag · Shift=Fine · Double-click=Reset${ontogglelock ? ' · Right-click=Lock' : ''})`}
>
  <div class="knob-badges">
    {#if diffed}<span class="badge-dot diff" title="Differs from compare slot"></span>{/if}
    {#if locked}<span class="badge-dot lock" title="Locked from randomize"></span>{/if}
  </div>
  <div
    class="knob-dial"
    class:dragging
    role="slider"
    tabindex={disabled ? -1 : 0}
    aria-label={label}
    aria-valuemin={min}
    aria-valuemax={max}
    aria-valuenow={value}
    aria-valuetext={displayValue ?? String(value)}
    style="width: {pxSize}px; height: {pxSize}px;"
    onpointerdown={onPointerDown}
    onpointermove={onPointerMove}
    onpointerup={onPointerUp}
    onpointercancel={onPointerUp}
    onwheel={onWheel}
    onkeydown={onKeyDown}
    ondblclick={onDblClick}
    oncontextmenu={onContextMenu}
  >
    <svg viewBox="0 0 60 60" width={pxSize} height={pxSize}>
      <path d={trackPath} class="knob-track" />
      {#if valuePath}
        <path d={valuePath} class="knob-arc" />
      {/if}
      <circle cx="30" cy="30" r="18" class="knob-cap" />
      <circle cx={dotPos.x} cy={dotPos.y} r="2.6" class="knob-indicator" />
    </svg>
  </div>
  <span class="knob-value mono">{displayValue ?? value}</span>
  <span class="knob-label">{label}</span>
</div>

<style>
  .knob-wrap {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    min-width: 58px;
    user-select: none;
    padding: 3px 2px;
  }

  .knob-wrap.disabled {
    opacity: 0.42;
    pointer-events: none;
  }

  .knob-badges {
    position: absolute;
    top: 2px;
    right: 4px;
    display: flex;
    gap: 3px;
  }

  .badge-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
  }

  .badge-dot.diff {
    background: var(--status-warn);
  }

  .badge-dot.lock {
    background: var(--accent-synth);
  }

  .knob-dial {
    cursor: ns-resize;
    border-radius: 50%;
    outline: none;
    touch-action: none;
  }

  .knob-dial:focus-visible {
    box-shadow: 0 0 0 2px var(--accent);
  }

  .knob-track {
    fill: none;
    stroke: var(--bg-control);
    stroke-width: 4.5;
    stroke-linecap: round;
  }

  .knob-arc {
    fill: none;
    stroke: var(--accent);
    stroke-width: 4.5;
    stroke-linecap: round;
  }

  .knob-cap {
    fill: var(--bg-elevated);
    stroke: var(--border-default);
    stroke-width: 1.4;
    transition: fill 0.1s ease, stroke 0.1s ease;
  }

  .knob-dial:hover .knob-cap,
  .knob-dial.dragging .knob-cap {
    fill: var(--bg-control);
    stroke: var(--accent);
  }

  .knob-indicator {
    fill: var(--text-primary);
  }

  .knob-value {
    font-size: 11px;
    color: var(--text-primary);
    line-height: 1.1;
  }

  .knob-label {
    font-size: 10px;
    color: var(--text-secondary);
    text-align: center;
    white-space: nowrap;
    max-width: 82px;
    overflow: hidden;
    text-overflow: ellipsis;
  }
</style>
