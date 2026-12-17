<script lang="ts">
  import { pianoStore, syncCoordinator } from '../../state/app.svelte';

  let probeCC = $state(113); // Reverb Dry/Wet
  let probeVal = $state(64);
  let probeMsb = $state(0);
  let probeLsb = $state(0);
  let probePc = $state(0);

  const allCCParams = $derived(
    [...pianoStore.registry.allWithCC()].sort((a, b) => (a.cc ?? 0) - (b.cc ?? 0)),
  );
</script>

<div class="view-root" style="--accent: var(--accent-system);">
  <div class="view-head">
    <div>
      <span class="layer-badge">Studio Tools · System & MIDI</span>
      <h2 class="view-title">MIDI Connection, CC Probe & Hardware Reference</h2>
    </div>
  </div>

  <div class="sys-grid">
    <!-- Connection & Port Selector -->
    <div class="studio-card">
      <div class="studio-card-header">
        <span class="studio-card-title">Web MIDI Transport & Channel</span>
        <span class="cc-tag">{syncCoordinator.mode.toUpperCase()}</span>
      </div>

      <div class="conn-actions">
        <button
          type="button"
          class="btn btn-accent"
          onclick={() => syncCoordinator.connectHardware()}
        >
          Connect Physical Nord Grand
        </button>
        <button
          type="button"
          class="btn"
          onclick={() => syncCoordinator.switchToDemo()}
        >
          Switch to Demo Mode
        </button>
        <button
          type="button"
          class="btn btn-danger"
          onclick={() => syncCoordinator.sendPanic()}
        >
          MIDI Panic
        </button>
      </div>

      <div class="form-grid">
        <label class="field-row">
          <span>Global MIDI Channel (Manual p. 23)</span>
          <select
            value={syncCoordinator.midiChannel}
            onchange={(e) => syncCoordinator.setMidiChannel(Number((e.currentTarget as HTMLSelectElement).value))}
          >
            {#each Array.from({ length: 16 }, (_, i) => i + 1) as ch (ch)}
              <option value={ch}>Channel {ch}</option>
            {/each}
          </select>
        </label>

        <label class="field-row">
          <span>MIDI Input Port (from Nord Grand)</span>
          <select
            value={syncCoordinator.selectedInputId ?? ''}
            disabled={syncCoordinator.mode !== 'hardware'}
            onchange={(e) =>
              syncCoordinator.selectPorts(
                (e.currentTarget as HTMLSelectElement).value,
                syncCoordinator.selectedOutputId ?? '',
              )}
          >
            <option value="">-- Select MIDI Input --</option>
            {#each syncCoordinator.inputs as p (p.id)}
              <option value={p.id}>{p.name}</option>
            {/each}
          </select>
        </label>

        <label class="field-row">
          <span>MIDI Output Port (to Nord Grand)</span>
          <select
            value={syncCoordinator.selectedOutputId ?? ''}
            disabled={syncCoordinator.mode !== 'hardware'}
            onchange={(e) =>
              syncCoordinator.selectPorts(
                syncCoordinator.selectedInputId ?? '',
                (e.currentTarget as HTMLSelectElement).value,
              )}
          >
            <option value="">-- Select MIDI Output --</option>
            {#each syncCoordinator.outputs as p (p.id)}
              <option value={p.id}>{p.name}</option>
            {/each}
          </select>
        </label>
      </div>

      <div class="rx-box">
        <span class="studio-card-title">Live Incoming Hardware CC Decoder</span>
        {#if syncCoordinator.lastIncomingCC}
          <div class="rx-readout mono">
            <span class="rx-big">CC#{syncCoordinator.lastIncomingCC.cc}</span>
            <span class="rx-big val">= {syncCoordinator.lastIncomingCC.value}</span>
            <span class="rx-lbl">{syncCoordinator.lastIncomingCC.paramLabel}</span>
          </div>
        {:else}
          <p class="rx-empty">Turn any knob or press any button on your Nord Grand to inspect live incoming CC values.</p>
        {/if}
      </div>
    </div>

    <!-- Raw CC & Bank/PC Probe -->
    <div class="studio-card">
      <div class="studio-card-header">
        <span class="studio-card-title">Raw MIDI CC & Bank/PC Hardware Probe</span>
        <span class="cc-tag">Ch {syncCoordinator.midiChannel}</span>
      </div>

      <div class="probe-block">
        <div class="probe-title">Send Control Change (CC)</div>
        <div class="probe-row">
          <label class="mini-field">
            <span>CC #</span>
            <input type="number" min="0" max="127" bind:value={probeCC} />
          </label>
          <label class="mini-field">
            <span>Value (0–127)</span>
            <input type="number" min="0" max="127" bind:value={probeVal} />
          </label>
          <button
            type="button"
            class="btn btn-accent"
            onclick={() => syncCoordinator.sendRawCC(probeCC, probeVal)}
          >
            Send CC
          </button>
        </div>
      </div>

      <div class="probe-block">
        <div class="probe-title">Send Bank Select + Program Change</div>
        <div class="probe-row">
          <label class="mini-field">
            <span>MSB (0/3/4/6)</span>
            <input type="number" min="0" max="127" bind:value={probeMsb} />
          </label>
          <label class="mini-field">
            <span>LSB</span>
            <input type="number" min="0" max="127" bind:value={probeLsb} />
          </label>
          <label class="mini-field">
            <span>PC</span>
            <input type="number" min="0" max="127" bind:value={probePc} />
          </label>
          <button
            type="button"
            class="btn btn-accent"
            onclick={() => syncCoordinator.sendRawBankProgram(probeMsb, probeLsb, probePc)}
          >
            Send PC
          </button>
        </div>
      </div>

      <div class="setup-checklist">
        <div class="probe-title">Nord Grand Hardware Setup Checklist (Manual pp. 22–23)</div>
        <ul>
          <li><strong>Shift + Program 3 (MIDI Menu):</strong> Set <em>MIDI Channel</em> to <code>{syncCoordinator.midiChannel}</code>.</li>
          <li><strong>MIDI Control Change:</strong> Set to <code>Send &amp; Receive</code> for bidirectional knob sync.</li>
          <li><strong>MIDI Program Change:</strong> Set to <code>Send &amp; Receive</code> for Program/Piano/Sample browsing.</li>
          <li><strong>Shift + Program 1 (System Menu):</strong> Set <em>Memory Protect</em> to <code>Off</code> to store edited programs on hardware.</li>
          <li><strong>Shift + Program 2 (Sound Menu):</strong> Fine-tune <em>Pedal Noise</em> and <em>String Res</em> levels (±6 dB).</li>
        </ul>
      </div>
    </div>
  </div>

  <!-- Official Nord Grand CC Map Reference -->
  <div class="studio-card">
    <div class="studio-card-header">
      <span class="studio-card-title">Complete Nord Grand MIDI CC Reference (OS v1.6x Appendix p. 25)</span>
      <span class="cc-tag">{allCCParams.length} Mapped Controllers</span>
    </div>
    <div class="cc-grid mono">
      {#each allCCParams as p (p.id)}
        <div class="cc-item">
          <span class="cc-num">CC {String(p.cc).padStart(3, ' ')}</span>
          <span class="cc-name">{p.label}</span>
          <span class="cc-cur">{pianoStore.registry.formatValue(p, pianoStore.getNumber(p.id))}</span>
        </div>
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

  .view-title {
    margin: 4px 0 0;
    font-size: 20px;
    font-weight: 700;
  }

  .sys-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
  }

  @media (max-width: 900px) {
    .sys-grid {
      grid-template-columns: 1fr;
    }
  }

  .conn-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 14px;
  }

  .form-grid {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .field-row {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 11.5px;
    color: var(--text-secondary);
  }

  .field-row select {
    height: 30px;
    padding: 0 8px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-default);
    background: var(--bg-canvas);
    color: var(--text-primary);
  }

  .rx-box {
    margin-top: 14px;
    padding: 12px;
    border-radius: var(--radius-md);
    background: var(--bg-canvas);
    border: 1px solid var(--border-subtle);
  }

  .rx-readout {
    display: flex;
    align-items: baseline;
    gap: 10px;
    margin-top: 6px;
    flex-wrap: wrap;
  }

  .rx-big {
    font-size: 16px;
    font-weight: 800;
    color: var(--oled-amber);
  }

  .rx-big.val {
    color: var(--accent-synth);
  }

  .rx-lbl {
    font-size: 12px;
    color: var(--text-secondary);
  }

  .rx-empty {
    margin: 6px 0 0;
    font-size: 11.5px;
    color: var(--text-muted);
  }

  .probe-block {
    padding: 10px 12px;
    border-radius: var(--radius-md);
    background: var(--bg-canvas);
    border: 1px solid var(--border-subtle);
    margin-bottom: 10px;
  }

  .probe-title {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--text-secondary);
    margin-bottom: 8px;
  }

  .probe-row {
    display: flex;
    align-items: flex-end;
    gap: 8px;
    flex-wrap: wrap;
  }

  .mini-field {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 10.5px;
    color: var(--text-muted);
  }

  .mini-field input {
    width: 74px;
    height: 28px;
    padding: 0 8px;
    border-radius: 4px;
    border: 1px solid var(--border-default);
    background: var(--bg-surface);
  }

  .setup-checklist {
    margin-top: 8px;
    font-size: 11.5px;
    color: var(--text-secondary);
  }

  .setup-checklist ul {
    margin: 4px 0 0;
    padding-left: 18px;
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .setup-checklist code {
    font-family: var(--font-mono);
    font-size: 11px;
    padding: 1px 5px;
    border-radius: 3px;
    background: var(--bg-canvas);
    color: var(--oled-amber);
  }

  .cc-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(265px, 1fr));
    gap: 6px;
    font-size: 11px;
  }

  .cc-item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 5px 8px;
    border-radius: 4px;
    background: var(--bg-canvas);
    border: 1px solid var(--border-subtle);
  }

  .cc-num {
    color: var(--oled-amber);
    font-weight: 700;
    white-space: pre;
  }

  .cc-name {
    flex: 1;
    color: var(--text-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .cc-cur {
    color: var(--text-muted);
    font-size: 10.5px;
  }
</style>
