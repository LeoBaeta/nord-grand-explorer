<script lang="ts">
  import { onMount } from 'svelte';
  import {
    createPatchFile,
    parsePatchJson,
    serializePatchJson,
    serializePatchMidiFile,
    type NordGrandPatchFile,
  } from '../../librarian/serializer';
  import { patchVault } from '../../librarian/vault';
  import { CURATED_PROGRAMS } from '../../schema';
  import { pianoStore, syncCoordinator } from '../../state/app.svelte';

  let patches = $state<NordGrandPatchFile[]>([]);
  let saveName = $state('');
  let saveCategory = $state('Stage Piano');
  let saveNotes = $state('');
  let statusMsg = $state<string | null>(null);
  let fileInput: HTMLInputElement | undefined;

  async function refreshVault() {
    patches = await patchVault.list();
  }

  onMount(() => {
    saveName = pianoStore.programTitle;
    void refreshVault();
  });

  async function saveCurrent() {
    const patch = createPatchFile(
      saveName.trim() || pianoStore.programTitle,
      pianoStore.snapshot(),
      { category: saveCategory, notes: saveNotes },
    );
    await patchVault.save(patch);
    statusMsg = `Saved "${patch.name}" to local Vault.`;
    saveNotes = '';
    await refreshVault();
  }

  function loadPatch(patch: NordGrandPatchFile) {
    syncCoordinator.applySnapshot(patch.values, patch.name, true);
    statusMsg = `Loaded & pushed "${patch.name}" to Nord Grand.`;
  }

  async function deletePatch(id: string, name: string) {
    await patchVault.remove(id);
    statusMsg = `Removed "${name}" from Vault.`;
    await refreshVault();
  }

  function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportJson(patch: NordGrandPatchFile) {
    const slug = patch.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'patch';
    downloadBlob(
      new Blob([serializePatchJson(patch)], { type: 'application/json' }),
      `${slug}.nordgrand.json`,
    );
  }

  function exportMidi(patch: NordGrandPatchFile) {
    const bytes = serializePatchMidiFile(patch, pianoStore.registry, syncCoordinator.midiChannel);
    const slug = patch.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'patch';
    downloadBlob(new Blob([bytes.buffer as ArrayBuffer], { type: 'audio/midi' }), `${slug}.mid`);
    statusMsg = `Exported "${patch.name}.mid" (Type-0 SMF ready for DAW recall).`;
  }

  async function onImportFile(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parsePatchJson(text);
      await patchVault.save(parsed);
      await refreshVault();
      statusMsg = `Imported "${parsed.name}" into Vault.`;
    } catch (err) {
      statusMsg = err instanceof Error ? err.message : 'Import failed.';
    } finally {
      input.value = '';
    }
  }
</script>

<div class="view-root" style="--accent: var(--accent-librarian);">
  <div class="view-head">
    <div>
      <span class="layer-badge">Studio Tools · Patch Librarian</span>
      <h2 class="view-title">Nord Grand Snapshot Vault</h2>
    </div>
    <div class="head-actions">
      <input
        bind:this={fileInput}
        type="file"
        accept=".json,.nordgrand.json"
        style="display:none"
        onchange={onImportFile}
      />
      <button type="button" class="btn" onclick={() => fileInput?.click()}>
        Import .nordgrand.json
      </button>
    </div>
  </div>

  {#if statusMsg}
    <div class="status-banner">{statusMsg}</div>
  {/if}

  <!-- Save Current Snapshot Card -->
  <div class="studio-card">
    <div class="studio-card-header">
      <span class="studio-card-title">Capture Current Nord Grand State</span>
      <span class="cc-tag">Piano + Sample + All 49 CCs</span>
    </div>
    <div class="save-form">
      <input
        type="text"
        class="field"
        placeholder="Snapshot name (e.g. Ballad Royal + Warm Pad)…"
        bind:value={saveName}
      />
      <select class="field cat" bind:value={saveCategory}>
        <option>Stage Piano</option>
        <option>Electric Piano</option>
        <option>Upright</option>
        <option>Layer</option>
        <option>Split</option>
        <option>Clavinet</option>
        <option>Ambient</option>
        <option>Custom</option>
      </select>
      <input
        type="text"
        class="field notes"
        placeholder="Stage notes (tempo, song key, pedal cue)…"
        bind:value={saveNotes}
      />
      <button type="button" class="btn btn-accent" onclick={saveCurrent}>
        Save to Vault
      </button>
    </div>
  </div>

  <!-- Local IndexedDB Vault -->
  <div class="studio-card">
    <div class="studio-card-header">
      <span class="studio-card-title">Saved Snapshots ({patches.length})</span>
      <span class="cc-tag">IndexedDB Local Storage</span>
    </div>

    <div class="vault-list">
      {#each patches as p (p.id)}
        <div class="vault-row">
          <div class="vault-info">
            <div class="vault-top">
              <span class="vault-name">{p.name}</span>
              <span class="vault-cat">{p.category}</span>
            </div>
            {#if p.notes}
              <p class="vault-notes">{p.notes}</p>
            {/if}
            <span class="vault-date mono">{new Date(p.createdAt).toLocaleString()}</span>
          </div>
          <div class="vault-actions">
            <button type="button" class="btn btn-sm btn-accent" onclick={() => loadPatch(p)}>
              Load & Push
            </button>
            <button type="button" class="btn btn-sm" onclick={() => exportMidi(p)} title="Export Type-0 MIDI file for DAW track recall">
              .mid
            </button>
            <button type="button" class="btn btn-sm" onclick={() => exportJson(p)}>
              .json
            </button>
            <button type="button" class="btn btn-sm btn-danger" onclick={() => deletePatch(p.id, p.name)}>
              ✕
            </button>
          </div>
        </div>
      {:else}
        <div class="empty">
          No snapshots saved yet. Dial in a sound on your Nord Grand and click <strong>Save to Vault</strong> above, or load a flagship template below.
        </div>
      {/each}
    </div>
  </div>

  <!-- Built-in Flagship Templates -->
  <div class="studio-card">
    <div class="studio-card-header">
      <span class="studio-card-title">Curated Nord Grand Stage Templates</span>
      <span class="cc-tag">{CURATED_PROGRAMS.length} Built-in Presets</span>
    </div>
    <div class="tpl-grid">
      {#each CURATED_PROGRAMS.slice(0, 8) as prog (prog.code)}
        <button
          type="button"
          class="tpl-card"
          onclick={() => syncCoordinator.selectProgram(prog.bankIndex, prog.slotIndex)}
        >
          <div class="tpl-top">
            <span class="mono tpl-code">{prog.code}</span>
            <span class="tpl-name">{prog.name}</span>
          </div>
          <p class="tpl-desc">{prog.description}</p>
        </button>
      {/each}
    </div>
  </div>
</div>

<style>
  .view-root {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .view-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .view-title {
    margin: 4px 0 0;
    font-size: 20px;
    font-weight: 700;
  }

  .status-banner {
    padding: 8px 12px;
    border-radius: var(--radius-sm);
    background: rgba(96, 165, 250, 0.14);
    border: 1px solid rgba(96, 165, 250, 0.4);
    color: #bfdbfe;
    font-size: 12px;
  }

  .save-form {
    display: grid;
    grid-template-columns: 1.4fr 0.8fr 1.4fr auto;
    gap: 8px;
  }

  @media (max-width: 860px) {
    .save-form {
      grid-template-columns: 1fr;
    }
  }

  .field {
    height: 30px;
    padding: 0 10px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-default);
    background: var(--bg-canvas);
    color: var(--text-primary);
    outline: none;
  }

  .field:focus {
    border-color: var(--accent-librarian);
  }

  .vault-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .vault-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 12px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border-subtle);
    background: var(--bg-canvas);
    flex-wrap: wrap;
  }

  .vault-info {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  .vault-top {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .vault-name {
    font-size: 13px;
    font-weight: 700;
  }

  .vault-cat {
    font-size: 10px;
    padding: 1px 6px;
    border-radius: 999px;
    background: var(--bg-elevated);
    color: var(--accent-librarian);
  }

  .vault-notes {
    margin: 0;
    font-size: 11.5px;
    color: var(--text-secondary);
  }

  .vault-date {
    font-size: 10px;
    color: var(--text-muted);
  }

  .vault-actions {
    display: flex;
    gap: 6px;
  }

  .tpl-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 8px;
  }

  .tpl-card {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 10px 12px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border-subtle);
    background: var(--bg-canvas);
    text-align: left;
  }

  .tpl-card:hover {
    border-color: var(--accent-librarian);
    background: var(--bg-elevated);
  }

  .tpl-top {
    display: flex;
    align-items: center;
    gap: 7px;
  }

  .tpl-code {
    font-size: 11px;
    font-weight: 700;
    color: var(--oled-amber);
  }

  .tpl-name {
    font-size: 12.5px;
    font-weight: 600;
  }

  .tpl-desc {
    margin: 0;
    font-size: 11px;
    color: var(--text-secondary);
  }

  .empty {
    padding: 20px;
    text-align: center;
    color: var(--text-muted);
    font-size: 12px;
  }
</style>
