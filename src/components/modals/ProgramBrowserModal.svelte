<script lang="ts">
  import { BANK_LETTERS, formatProgramSlot } from '../../protocol/midi-codec';
  import { CURATED_PROGRAMS, LIVE_SLOT_DEFAULTS } from '../../schema';
  import { pianoStore, syncCoordinator } from '../../state/app.svelte';

  interface Props {
    open: boolean;
    onclose: () => void;
  }

  let { open, onclose }: Props = $props();

  let selectedBank = $state<number | 'all' | 'live'>('all');
  let search = $state('');
  let editingCode = $state<string | null>(null);
  let editDraft = $state('');

  const activeBank = $derived(pianoStore.getNumber('sel.programBank'));
  const activeSlot = $derived(pianoStore.getNumber('sel.programSlot'));
  const isLive = $derived(pianoStore.getNumber('sel.isLive') === 1);
  const activeLive = $derived(pianoStore.getNumber('sel.liveSlot'));

  interface BrowserRow {
    bankIndex: number;
    slotIndex: number;
    code: string;
    name: string;
    category: string;
    description: string;
    curated: boolean;
  }

  const rows = $derived.by<BrowserRow[]>(() => {
    const q = search.trim().toLowerCase();
    const list: BrowserRow[] = [];

    if (selectedBank === 'all') {
      // Show curated flagship programs first, or all filtered banks when searching
      for (const p of CURATED_PROGRAMS) {
        const customName = pianoStore.getProgramLabel(p.bankIndex, p.slotIndex);
        if (
          !q ||
          customName.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
        ) {
          list.push({
            bankIndex: p.bankIndex,
            slotIndex: p.slotIndex,
            code: p.code,
            name: customName,
            category: p.category,
            description: p.description,
            curated: true,
          });
        }
      }
      return list;
    }

    if (typeof selectedBank === 'number') {
      for (let s = 0; s < 25; s++) {
        const code = formatProgramSlot(selectedBank, s);
        const curated = CURATED_PROGRAMS.find(
          (p) => p.bankIndex === selectedBank && p.slotIndex === s,
        );
        const name = pianoStore.getProgramLabel(selectedBank, s);
        const category = curated?.category ?? 'User / Bank Slot';
        if (
          !q ||
          name.toLowerCase().includes(q) ||
          code.toLowerCase().includes(q) ||
          category.toLowerCase().includes(q)
        ) {
          list.push({
            bankIndex: selectedBank,
            slotIndex: s,
            code,
            name,
            category,
            description: curated?.description ?? 'Standard Nord Grand program memory slot (Bank MSB 0)',
            curated: Boolean(curated),
          });
        }
      }
    }
    return list;
  });

  function beginRename(code: string, currentName: string, e: MouseEvent) {
    e.stopPropagation();
    editingCode = code;
    editDraft = currentName;
  }

  function commitRename(code: string) {
    pianoStore.setCustomProgramName(code, editDraft);
    if (pianoStore.currentSlotLabel === code) {
      pianoStore.programTitle = editDraft.trim() || code;
    }
    editingCode = null;
  }

  function onKeyDown(e: KeyboardEvent) {
    if (open && e.key === 'Escape') {
      e.preventDefault();
      onclose();
    }
  }
</script>

<svelte:window onkeydown={onKeyDown} />

{#if open}
  <div class="modal-backdrop" role="presentation" onclick={onclose}>
    <div
      class="modal-card"
      role="dialog"
      aria-modal="true"
      aria-label="Nord Grand Program Browser"
      tabindex="-1"
      onclick={(e) => e.stopPropagation()}
      onkeydown={(e) => e.key === 'Escape' && onclose()}
    >
      <div class="modal-head">
        <div>
          <h3 class="modal-title">Nord Grand Program Browser (A:11 – P:55 & Live 1–5)</h3>
          <p class="modal-sub">
            Click any program to audition immediately via Bank Select + Program Change · Stays open while auditioning
          </p>
        </div>
        <button type="button" class="btn btn-accent" onclick={onclose}>Done</button>
      </div>

      <div class="bank-strip">
        <button
          type="button"
          class="bank-pill"
          class:active={selectedBank === 'all'}
          onclick={() => (selectedBank = 'all')}
        >
          Flagship
        </button>
        <button
          type="button"
          class="bank-pill live"
          class:active={selectedBank === 'live'}
          onclick={() => (selectedBank = 'live')}
        >
          Live 1–5
        </button>
        {#each BANK_LETTERS as letter, idx (letter)}
          <button
            type="button"
            class="bank-pill mono"
            class:active={selectedBank === idx}
            onclick={() => (selectedBank = idx)}
          >
            {letter}
          </button>
        {/each}
      </div>

      {#if selectedBank !== 'live'}
        <div class="search-row">
          <input
            type="text"
            class="search-box"
            placeholder="Filter by name, slot code (e.g. A:45), or category…"
            bind:value={search}
          />
        </div>
      {/if}

      <div class="list-body">
        {#if selectedBank === 'live'}
          <div class="live-grid">
            {#each LIVE_SLOT_DEFAULTS as live (live.index)}
              <button
                type="button"
                class="prog-item"
                class:selected={isLive && activeLive === live.index}
                onclick={() => syncCoordinator.selectLiveSlot(live.index)}
              >
                <span class="prog-code mono live-tag">LIVE {live.index + 1}</span>
                <div class="prog-info">
                  <span class="prog-name">{live.name}</span>
                  <span class="prog-desc">Auto-saving Live Mode memory (Bank MSB 6)</span>
                </div>
              </button>
            {/each}
          </div>
        {:else}
          {#each rows as row (row.code)}
            {@const isSel = !isLive && activeBank === row.bankIndex && activeSlot === row.slotIndex}
            <div
              class="prog-item"
              class:selected={isSel}
              onclick={() => syncCoordinator.selectProgram(row.bankIndex, row.slotIndex)}
              role="button"
              tabindex="0"
              onkeydown={(e) => e.key === 'Enter' && syncCoordinator.selectProgram(row.bankIndex, row.slotIndex)}
            >
              <span class="prog-code mono">{row.code}</span>
              <div class="prog-info">
                {#if editingCode === row.code}
                  <div class="rename-row" role="presentation" onclick={(e) => e.stopPropagation()}>
                    <input
                      type="text"
                      class="rename-input"
                      bind:value={editDraft}
                      onkeydown={(e) => e.key === 'Enter' && commitRename(row.code)}
                    />
                    <button type="button" class="btn btn-sm btn-accent" onclick={() => commitRename(row.code)}>
                      Save
                    </button>
                  </div>
                {:else}
                  <span class="prog-name">{row.name}</span>
                  <span class="prog-desc">{row.description}</span>
                {/if}
              </div>
              <span class="prog-cat">{row.category}</span>
              <button
                type="button"
                class="btn btn-sm"
                onclick={(e) => beginRename(row.code, row.name, e)}
                title="Rename local label for this slot to match your Nord Sound Manager bank"
              >
                ✎
              </button>
            </div>
          {:else}
            <div class="empty">No matching programs.</div>
          {/each}
        {/if}
      </div>
    </div>
  </div>
{/if}

<style>
  .modal-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(5, 7, 11, 0.74);
    backdrop-filter: blur(4px);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 180;
    padding: 20px;
  }

  .modal-card {
    width: min(820px, 95vw);
    max-height: 85vh;
    background: var(--bg-surface);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-lg);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.65);
  }

  .modal-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 14px 16px;
    border-bottom: 1px solid var(--border-subtle);
  }

  .modal-title {
    margin: 0;
    font-size: 14px;
    font-weight: 700;
  }

  .modal-sub {
    margin: 2px 0 0;
    font-size: 11.5px;
    color: var(--text-muted);
  }

  .bank-strip {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    padding: 10px 16px;
    border-bottom: 1px solid var(--border-subtle);
    background: var(--bg-rail);
  }

  .bank-pill {
    height: 26px;
    min-width: 28px;
    padding: 0 8px;
    border-radius: 4px;
    border: 1px solid var(--border-default);
    background: var(--bg-elevated);
    color: var(--text-secondary);
    font-size: 11px;
    font-weight: 600;
  }

  .bank-pill.active {
    background: var(--nord-red);
    border-color: var(--nord-red-bright);
    color: #fff;
  }

  .bank-pill.live.active {
    background: #d97706;
    border-color: #f59e0b;
  }

  .search-row {
    padding: 10px 16px;
    border-bottom: 1px solid var(--border-subtle);
  }

  .search-box {
    width: 100%;
    height: 32px;
    padding: 0 10px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-default);
    background: var(--bg-canvas);
    color: var(--text-primary);
    outline: none;
  }

  .search-box:focus {
    border-color: var(--nord-red-bright);
  }

  .list-body {
    flex: 1;
    overflow-y: auto;
    padding: 10px 16px 16px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .live-grid {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .prog-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 9px 12px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border-subtle);
    background: var(--bg-canvas);
    text-align: left;
    cursor: pointer;
    transition: border-color 0.12s ease, background 0.12s ease;
  }

  .prog-item:hover {
    border-color: var(--border-strong);
    background: var(--bg-elevated);
  }

  .prog-item.selected {
    border-color: var(--nord-red-bright);
    background: color-mix(in srgb, var(--nord-red) 14%, var(--bg-elevated));
  }

  .prog-code {
    font-size: 12px;
    font-weight: 800;
    color: var(--oled-amber);
    min-width: 48px;
  }

  .prog-code.live-tag {
    min-width: 58px;
  }

  .prog-info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .prog-name {
    font-size: 13px;
    font-weight: 600;
    color: var(--text-primary);
  }

  .prog-desc {
    font-size: 11px;
    color: var(--text-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .prog-cat {
    font-size: 10.5px;
    padding: 2px 7px;
    border-radius: 999px;
    background: var(--bg-elevated);
    color: var(--text-secondary);
    border: 1px solid var(--border-subtle);
    white-space: nowrap;
  }

  .rename-row {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .rename-input {
    flex: 1;
    height: 24px;
    padding: 0 8px;
    border-radius: 4px;
    border: 1px solid var(--nord-red-bright);
    background: var(--bg-surface);
    color: var(--text-primary);
  }

  .empty {
    padding: 28px;
    text-align: center;
    color: var(--text-muted);
  }
</style>
