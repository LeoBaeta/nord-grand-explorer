<script lang="ts">
  interface Props {
    label: string;
    value: number;
    min?: number;
    max?: number;
    defaultValue?: number;
    displayValue?: string;
    height?: number;
    disabled?: boolean;
    highlighted?: boolean;
    onchange: (value: number) => void;
    ongesturestart?: () => void;
    ongestureend?: () => void;
  }

  let {
    label,
    value,
    min = 0,
    max = 127,
    defaultValue = 100,
    displayValue,
    height = 126,
    disabled = false,
    highlighted = false,
    onchange,
    ongesturestart,
    ongestureend,
  }: Props = $props();

  const norm = $derived(max > min ? Math.max(0, Math.min(1, (value - min) / (max - min))) : 0);

  let dragging = $state(false);
  let trackEl: HTMLDivElement | undefined;

  function updateFromClientY(clientY: number) {
    if (!trackEl) return;
    const rect = trackEl.getBoundingClientRect();
    const ratio = 1 - Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    const next = Math.round(min + ratio * (max - min));
    if (next !== value) onchange(next);
  }

  function onPointerDown(e: PointerEvent) {
    if (disabled || e.button !== 0) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragging = true;
    ongesturestart?.();
    updateFromClientY(e.clientY);
  }

  function onPointerMove(e: PointerEvent) {
    if (!dragging) return;
    updateFromClientY(e.clientY);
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

  function onKeyDown(e: KeyboardEvent) {
    if (disabled) return;
    const step = e.shiftKey ? 10 : 1;
    let next = value;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') next = Math.min(max, value + step);
    else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') next = Math.max(min, value - step);
    else if (e.key === 'Home') next = min;
    else if (e.key === 'End') next = max;
    else return;
    e.preventDefault();
    if (next !== value) onchange(next);
  }
</script>

<div class="fader-wrap" class:disabled class:param-highlight={highlighted}>
  <span class="fader-val mono">{displayValue ?? value}</span>
  <div
    class="fader-track"
    bind:this={trackEl}
    role="slider"
    tabindex={disabled ? -1 : 0}
    aria-label={label}
    aria-valuemin={min}
    aria-valuemax={max}
    aria-valuenow={value}
    aria-valuetext={displayValue ?? String(value)}
    style="height: {height}px;"
    onpointerdown={onPointerDown}
    onpointermove={onPointerMove}
    onpointerup={onPointerUp}
    onpointercancel={onPointerUp}
    onkeydown={onKeyDown}
    ondblclick={() => !disabled && onchange(defaultValue)}
  >
    <div class="fader-fill" style="height: {(norm * 100).toFixed(1)}%;"></div>
    <div class="fader-thumb" style="bottom: calc({(norm * 100).toFixed(1)}% - 8px);">
      <span class="thumb-line"></span>
    </div>
  </div>
  <span class="fader-lbl">{label}</span>
</div>

<style>
  .fader-wrap {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    user-select: none;
  }

  .fader-wrap.disabled {
    opacity: 0.4;
    pointer-events: none;
  }

  .fader-val {
    font-size: 11px;
    color: var(--text-primary);
  }

  .fader-track {
    position: relative;
    width: 22px;
    background: var(--bg-canvas);
    border: 1px solid var(--border-default);
    border-radius: 6px;
    cursor: ns-resize;
    touch-action: none;
    outline: none;
  }

  .fader-track:focus-visible {
    box-shadow: 0 0 0 2px var(--accent);
  }

  .fader-fill {
    position: absolute;
    left: 2px;
    right: 2px;
    bottom: 2px;
    background: color-mix(in srgb, var(--accent) 42%, transparent);
    border-radius: 4px;
    pointer-events: none;
  }

  .fader-thumb {
    position: absolute;
    left: -5px;
    right: -5px;
    height: 16px;
    background: var(--bg-elevated);
    border: 1px solid var(--border-strong);
    border-radius: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.45);
    pointer-events: none;
  }

  .thumb-line {
    width: 14px;
    height: 2px;
    background: var(--accent);
    border-radius: 1px;
  }

  .fader-lbl {
    font-size: 10px;
    color: var(--text-secondary);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
</style>
