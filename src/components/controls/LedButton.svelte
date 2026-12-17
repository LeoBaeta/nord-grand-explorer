<script lang="ts">
  interface Props {
    label: string;
    active: boolean;
    color?: string;
    highlighted?: boolean;
    disabled?: boolean;
    compact?: boolean;
    onclick: () => void;
  }

  let {
    label,
    active,
    color,
    highlighted = false,
    disabled = false,
    compact = false,
    onclick,
  }: Props = $props();
</script>

<button
  type="button"
  class="led-btn"
  class:active
  class:compact
  class:param-highlight={highlighted}
  style={color ? `--led-color: ${color};` : ''}
  aria-pressed={active}
  {disabled}
  {onclick}
>
  <span class="led-dot"></span>
  <span>{label}</span>
</button>

<style>
  .led-btn {
    --led-color: var(--accent);
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 28px;
    padding: 0 10px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-default);
    background: var(--bg-elevated);
    color: var(--text-secondary);
    font-size: 11.5px;
    font-weight: 600;
    transition: all 0.12s ease;
  }

  .led-btn.compact {
    height: 24px;
    padding: 0 8px;
    font-size: 10.5px;
  }

  .led-btn:hover:not(:disabled) {
    border-color: var(--border-strong);
    color: var(--text-primary);
  }

  .led-btn.active {
    background: color-mix(in srgb, var(--led-color) 18%, var(--bg-elevated));
    border-color: color-mix(in srgb, var(--led-color) 55%, transparent);
    color: var(--text-primary);
  }

  .led-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #3a4052;
    border: 1px solid rgba(0, 0, 0, 0.35);
    transition: all 0.12s ease;
  }

  .led-btn.active .led-dot {
    background: var(--led-color);
    box-shadow: 0 0 8px var(--led-color);
  }
</style>
