<script lang="ts">
  interface Props {
    label?: string;
    options: readonly string[];
    value: number;
    highlighted?: boolean;
    disabled?: boolean;
    compact?: boolean;
    onchange: (index: number) => void;
  }

  let {
    label,
    options,
    value,
    highlighted = false,
    disabled = false,
    compact = false,
    onchange,
  }: Props = $props();
</script>

<div class="seg-wrap" class:param-highlight={highlighted} class:disabled>
  {#if label}
    <span class="seg-label">{label}</span>
  {/if}
  <div class="seg-row" class:compact role="radiogroup" aria-label={label ?? 'Options'}>
    {#each options as opt, i (i)}
      <button
        type="button"
        role="radio"
        aria-checked={value === i}
        class="seg-btn"
        class:active={value === i}
        {disabled}
        onclick={() => onchange(i)}
      >
        <span class="led"></span>
        <span>{opt}</span>
      </button>
    {/each}
  </div>
</div>

<style>
  .seg-wrap {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .seg-wrap.disabled {
    opacity: 0.45;
  }

  .seg-label {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: var(--text-muted);
  }

  .seg-row {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 3px;
    background: var(--bg-canvas);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    padding: 3px;
  }

  .seg-btn {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--text-secondary);
    padding: 4px 8px;
    border-radius: 3px;
    font-size: 11px;
    font-weight: 500;
    transition: all 0.12s ease;
  }

  .compact .seg-btn {
    padding: 3px 6px;
    font-size: 10.5px;
  }

  .seg-btn:hover:not(:disabled) {
    background: var(--bg-elevated);
    color: var(--text-primary);
  }

  .seg-btn.active {
    background: color-mix(in srgb, var(--accent) 22%, var(--bg-elevated));
    border-color: color-mix(in srgb, var(--accent) 55%, transparent);
    color: var(--text-primary);
    font-weight: 600;
  }

  .led {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--border-default);
    flex-shrink: 0;
  }

  .seg-btn.active .led {
    background: var(--accent);
    box-shadow: 0 0 6px var(--accent);
  }
</style>
