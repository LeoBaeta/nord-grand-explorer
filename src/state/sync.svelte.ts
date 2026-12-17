import { SvelteSet } from 'svelte/reactivity';
import { TxQueue } from '../midi/tx-queue';
import type { ConnectionStatus, MidiPortInfo, MidiTransport } from '../midi/transport';
import { VirtualNordGrand } from '../midi/virtual-device';
import { WebMidiTransport } from '../midi/web-midi';
import {
  clampChannel,
  decodeMidiMessage,
  decodeSteppedCC,
  encodeBankProgram,
  encodeCC,
  encodeNoteOff,
  encodeNoteOn,
  encodePanic,
  encodeSteppedCC,
  formatHex,
  formatMidiNote,
  formatProgramSlot,
  liveSlotToMidi,
  midiToLiveSlot,
  midiToSampleNumber,
  NORD_BANK_MSB,
  PIANO_TYPE_NAMES,
  sampleNumberToMidi,
} from '../protocol/midi-codec';
import { CURATED_PROGRAMS, findSampleByNumber, LIVE_SLOT_DEFAULTS, type ParamSection } from '../schema';
import type { HistoryStore, ParamChange } from './history.svelte';
import type { PianoStore } from './piano.svelte';
import { generateMusicalRandom } from './randomizer';

export interface IncomingCCSample {
  readonly cc: number;
  readonly value: number;
  readonly paramLabel: string;
  readonly timestamp: number;
}

/**
 * Coordinates PianoStore, HistoryStore, TxQueue, WebMidiTransport, and VirtualNordGrand.
 * Handles both outbound MIDI CC / Bank+PC transmission and live inbound MIDI capture
 * from the physical Nord Grand front panel and keyboard.
 */
export class SyncCoordinator {
  readonly store: PianoStore;
  readonly history: HistoryStore;
  readonly virtualDevice: VirtualNordGrand;
  readonly webMidi: WebMidiTransport;
  readonly lockedParams = new SvelteSet<string>();

  mode = $state<'demo' | 'hardware'>('demo');
  status = $state<ConnectionStatus>('demo');
  midiChannel = $state<number>(1);
  inputs = $state<MidiPortInfo[]>([]);
  outputs = $state<MidiPortInfo[]>([]);
  selectedInputId = $state<string | null>(null);
  selectedOutputId = $state<string | null>(null);
  errorMessage = $state<string | null>(null);
  lastIncomingCC = $state<IncomingCCSample | null>(null);

  private activeTransport: MidiTransport;
  private readonly txQueue: TxQueue;
  private unsubMessage: (() => void) | null = null;
  private unsubPorts: (() => void) | null = null;

  // Track incoming Bank Select MSB / LSB state for RX Program Change decoding
  private rxBankMsb = 0;
  private rxBankLsb = 0;

  constructor(store: PianoStore, history: HistoryStore) {
    this.store = store;
    this.history = history;
    this.virtualDevice = new VirtualNordGrand(store.registry);
    this.webMidi = new WebMidiTransport();
    this.activeTransport = this.virtualDevice;

    this.txQueue = new TxQueue((bytes, summary) => {
      this.activeTransport.send(bytes);
      this.store.appendLog('tx', summary, formatHex(bytes));
    }, 8);

    this.attachTransport(this.virtualDevice);
    this.refreshPortLists();
  }

  private attachTransport(transport: MidiTransport): void {
    this.unsubMessage?.();
    this.unsubPorts?.();
    this.activeTransport = transport;

    this.unsubMessage = transport.onMessage((data) => {
      this.handleIncomingMidi(data);
    });

    this.unsubPorts = transport.onPortsChange((ins, outs) => {
      this.inputs = ins;
      this.outputs = outs;
      this.selectedInputId = transport.getSelectedInputId();
      this.selectedOutputId = transport.getSelectedOutputId();
      this.status = transport.getStatus();
    });
  }

  private refreshPortLists(): void {
    this.inputs = this.activeTransport.getInputs();
    this.outputs = this.activeTransport.getOutputs();
    this.selectedInputId = this.activeTransport.getSelectedInputId();
    this.selectedOutputId = this.activeTransport.getSelectedOutputId();
    this.status = this.activeTransport.getStatus();
  }

  setMidiChannel(ch: number): void {
    this.midiChannel = clampChannel(ch);
    this.virtualDevice.setChannel(this.midiChannel);
  }

  async connectHardware(inputId?: string, outputId?: string): Promise<void> {
    this.errorMessage = null;
    this.status = 'connecting';
    try {
      await this.webMidi.connect(inputId, outputId);
      this.mode = 'hardware';
      this.attachTransport(this.webMidi);
      this.refreshPortLists();
      if (this.webMidi.getStatus() !== 'connected') {
        this.errorMessage =
          'Web MIDI enabled, but no Nord Grand port was auto-detected. Select your MIDI ports below.';
      }
    } catch (err) {
      this.status = this.webMidi.getStatus();
      this.errorMessage = err instanceof Error ? err.message : 'Failed to open Web MIDI.';
    }
  }

  switchToDemo(): void {
    this.errorMessage = null;
    this.webMidi.disconnect();
    this.txQueue.clear();
    this.mode = 'demo';
    this.attachTransport(this.virtualDevice);
    this.refreshPortLists();
  }

  async selectPorts(inputId: string, outputId: string): Promise<void> {
    if (this.mode !== 'hardware') return;
    await this.connectHardware(inputId || undefined, outputId || undefined);
  }

  /** Set a parameter from the UI, record Undo, and transmit its MIDI CC if mapped. */
  setParam(id: string, value: number): void {
    const def = this.store.registry.get(id);
    if (!def) return;
    const prev = this.store.getNumber(id);
    const clamped = Math.max(def.min, Math.min(def.max, Math.round(value)));
    if (prev === clamped) return;

    this.store.setNumber(id, clamped, true);
    this.history.recordChange(id, prev, clamped, def.label);
    this.transmitParamCC(id, clamped);
  }

  beginGesture(label: string): void {
    this.history.beginGesture(label);
  }

  endGesture(): void {
    this.history.endGesture();
  }

  toggleLock(id: string): void {
    if (this.lockedParams.has(id)) this.lockedParams.delete(id);
    else this.lockedParams.add(id);
  }

  /** Select a Nord Grand Program (Banks A–P, slots 0..24) via Bank MSB 0 + LSB + PC. */
  selectProgram(bankIndex: number, slotIndex: number): void {
    const b = Math.max(0, Math.min(15, Math.round(bankIndex)));
    const s = Math.max(0, Math.min(24, Math.round(slotIndex)));
    const code = formatProgramSlot(b, s);

    this.store.setNumber('sel.isLive', 0, false);
    this.store.setNumber('sel.programBank', b, false);
    this.store.setNumber('sel.programSlot', s, false);
    this.store.programTitle = this.store.getProgramLabel(b, s);
    this.store.edited = false;

    const frames = encodeBankProgram(this.midiChannel, NORD_BANK_MSB.PROGRAM, b, s);
    this.txQueue.enqueue({ bytes: frames[0], summary: `Bank MSB 0 (Program)` });
    this.txQueue.enqueue({ bytes: frames[1], summary: `Bank LSB ${b} (Bank ${code[0]})` });
    this.txQueue.enqueue({ bytes: frames[2], summary: `Program ${code} · ${this.store.programTitle}` });

    // In Demo Mode, also update local selection parameters from curated preset if present
    if (this.mode === 'demo') {
      const curated = CURATED_PROGRAMS.find((p) => p.bankIndex === b && p.slotIndex === s);
      if (curated) {
        this.store.applyBatch(curated.values, false);
        this.store.edited = false;
      }
    }
  }

  /** Select one of the 5 auto-saving Live Mode slots (Live 1–5) via Bank MSB 6. */
  selectLiveSlot(liveIndex: number): void {
    const idx = Math.max(0, Math.min(4, Math.round(liveIndex)));
    const { msb, lsb, pc } = liveSlotToMidi(idx);

    this.store.setNumber('sel.isLive', 1, false);
    this.store.setNumber('sel.liveSlot', idx, false);
    this.store.programTitle = this.store.getLiveLabel(idx);
    this.store.edited = false;

    const frames = encodeBankProgram(this.midiChannel, msb, lsb, pc);
    this.txQueue.enqueue({ bytes: frames[0], summary: `Bank MSB ${msb} (Live Mode)` });
    this.txQueue.enqueue({ bytes: frames[1], summary: `Bank LSB ${lsb}` });
    this.txQueue.enqueue({ bytes: frames[2], summary: `Live ${idx + 1} (PC ${pc})` });

    if (this.mode === 'demo') {
      const liveDef = LIVE_SLOT_DEFAULTS[idx];
      const base = CURATED_PROGRAMS.find((p) => p.code === liveDef?.baseCode);
      if (base) {
        this.store.applyBatch(base.values, false);
        this.store.edited = false;
      }
    }
  }

  /** Select a Piano Type (0..5) and Model (PC 0..X) directly via Bank MSB 3 + LSB + PC. */
  selectPiano(typeIndex: number, modelPc: number): void {
    const t = Math.max(0, Math.min(5, Math.round(typeIndex)));
    const m = Math.max(0, Math.min(127, Math.round(modelPc)));
    this.store.setNumber('sel.pianoType', t, false);
    this.store.setNumber('sel.pianoModel', m, false);
    this.store.edited = true;

    const frames = encodeBankProgram(this.midiChannel, NORD_BANK_MSB.PIANO, t, m);
    this.txQueue.enqueue({ bytes: frames[0], summary: `Bank MSB 3 (Piano)` });
    this.txQueue.enqueue({ bytes: frames[1], summary: `Piano Type ${PIANO_TYPE_NAMES[t]} (LSB ${t})` });
    this.txQueue.enqueue({ bytes: frames[2], summary: `Piano Model ${this.store.activePianoName} (PC ${m})` });
  }

  /** Select a Sample Synth sound (1..400) via Bank MSB 4 + LSB + PC. */
  selectSample(sampleNumber: number, applyPresetEnvelope = true): void {
    const num = Math.max(1, Math.min(400, Math.round(sampleNumber)));
    const { msb, lsb, pc } = sampleNumberToMidi(num);
    this.store.setNumber('sel.sampleNumber', num, false);
    this.store.edited = true;

    const frames = encodeBankProgram(this.midiChannel, msb, lsb, pc);
    this.txQueue.enqueue({ bytes: frames[0], summary: `Bank MSB 4 (Sample)` });
    this.txQueue.enqueue({ bytes: frames[1], summary: `Sample Bank LSB ${lsb}` });
    this.txQueue.enqueue({ bytes: frames[2], summary: `Sample #${num} · ${this.store.activeSampleName}` });

    // Mirror Nord Grand behavior (Manual p. 13): loading a sample recalls its default envelope
    if (applyPresetEnvelope) {
      const sample = findSampleByNumber(num);
      if (sample) {
        this.store.setNumber('synth.attack', sample.defaultAttack, false);
        this.store.setNumber('synth.decayRelease', sample.defaultDecayRelease, false);
        this.store.setNumber('synth.ampDyn', sample.defaultAmpDyn, false);
        this.store.setNumber('synth.filterDyn', sample.defaultFilterDyn, false);
      }
    }
  }

  /** Push the complete current editor snapshot (Piano/Sample selection + all CCs) to the Nord Grand. */
  pushAll(includeSelections = true): void {
    if (includeSelections) {
      this.selectPiano(
        this.store.getNumber('sel.pianoType'),
        this.store.getNumber('sel.pianoModel'),
      );
      this.selectSample(this.store.getNumber('sel.sampleNumber'), false);
    }

    for (const def of this.store.registry.allWithCC()) {
      if (def.section === 'pedals') continue;
      this.transmitParamCC(def.id, this.store.getNumber(def.id));
    }
  }

  /** Apply a full snapshot (e.g. from Librarian or Factory template) and transmit to hardware. */
  applySnapshot(
    values: Record<string, number>,
    title?: string,
    pushToHardware = true,
  ): void {
    const changes: ParamChange[] = [];
    for (const [id, next] of Object.entries(values)) {
      const def = this.store.registry.get(id);
      if (!def) continue;
      const before = this.store.getNumber(id);
      const clamped = Math.max(def.min, Math.min(def.max, Math.round(next)));
      if (before !== clamped) {
        changes.push({ id, before, after: clamped });
        this.store.setNumber(id, clamped, false);
      }
    }
    if (title) this.store.programTitle = title;
    this.store.edited = false;
    this.history.recordBatch(changes, title ? `Load ${title}` : 'Load Snapshot');

    if (pushToHardware) {
      this.pushAll(true);
    }
  }

  /** Audition a note (for the interactive 88-key keybed). */
  playNoteOn(note: number, velocity = 96): void {
    this.store.noteOn(note);
    const bytes = encodeNoteOn(this.midiChannel, note, velocity);
    this.txQueue.enqueueImmediate(bytes, `Note On ${formatMidiNote(note)} (vel ${velocity})`);
  }

  playNoteOff(note: number): void {
    this.store.noteOff(note);
    const bytes = encodeNoteOff(this.midiChannel, note);
    this.txQueue.enqueueImmediate(bytes, `Note Off ${formatMidiNote(note)}`);
  }

  /** Send Panic (All Notes Off + reset Sustain/Sostenuto/Soft pedals). */
  sendPanic(): void {
    this.store.clearNotes();
    this.store.setNumber('pedal.sustain', 0, false);
    this.store.setNumber('pedal.sostenuto', 0, false);
    this.store.setNumber('pedal.soft', 0, false);
    const frames = encodePanic(this.midiChannel);
    for (const f of frames) {
      this.txQueue.enqueueImmediate(f, 'Panic · All Notes Off & Pedal Reset');
    }
  }

  /** Raw MIDI CC probe for hardware verification in System & MIDI. */
  sendRawCC(cc: number, value: number): void {
    const bytes = encodeCC(this.midiChannel, cc, value);
    this.txQueue.enqueueImmediate(bytes, `Raw Probe CC#${cc} = ${value}`);
  }

  /** Raw Bank Select + Program Change probe for hardware verification. */
  sendRawBankProgram(msb: number, lsb: number, pc: number): void {
    const frames = encodeBankProgram(this.midiChannel, msb, lsb, pc);
    this.txQueue.enqueue({ bytes: frames[0], summary: `Raw Probe Bank MSB ${msb}` });
    this.txQueue.enqueue({ bytes: frames[1], summary: `Raw Probe Bank LSB ${lsb}` });
    this.txQueue.enqueue({ bytes: frames[2], summary: `Raw Probe PC ${pc}` });
  }

  toggleCompare(): void {
    const { diff } = this.history.switchSlot(this.store.snapshot());
    for (const [id, val] of Object.entries(diff)) {
      this.store.setNumber(id, val, false);
      this.transmitParamCC(id, val);
    }
  }

  undo(): void {
    const entry = this.history.popUndo();
    if (!entry) return;
    for (const c of entry.changes) {
      this.store.setNumber(c.id, c.before, false);
      this.transmitParamCC(c.id, c.before);
    }
  }

  redo(): void {
    const entry = this.history.popRedo();
    if (!entry) return;
    for (const c of entry.changes) {
      this.store.setNumber(c.id, c.after, false);
      this.transmitParamCC(c.id, c.after);
    }
  }

  randomizeSections(sections: readonly ParamSection[], label = 'Randomize'): void {
    const next = generateMusicalRandom(this.store.registry, sections, this.lockedParams);
    const changes: ParamChange[] = [];
    for (const [id, val] of Object.entries(next)) {
      const before = this.store.getNumber(id);
      if (before !== val) {
        changes.push({ id, before, after: val });
        this.store.setNumber(id, val, true);
        this.transmitParamCC(id, val);
      }
    }
    this.history.recordBatch(changes, label);
  }

  private transmitParamCC(id: string, value: number): void {
    const def = this.store.registry.get(id);
    if (!def || def.cc === undefined) return;
    const ccVal = def.steppedCC
      ? encodeSteppedCC(value - def.min, def.max - def.min + 1)
      : value;
    const bytes = encodeCC(this.midiChannel, def.cc, ccVal);
    const formatted = this.store.registry.formatValue(def, value);
    this.txQueue.enqueue({
      bytes,
      coalesceKey: `cc:${this.midiChannel}:${def.cc}`,
      summary: `${def.label} = ${formatted} (CC#${def.cc}=${ccVal})`,
    });
  }

  private handleIncomingMidi(data: Uint8Array): void {
    const decoded = decodeMidiMessage(data);
    const hex = formatHex(data);

    if (decoded.kind === 'cc') {
      if (decoded.channel !== this.midiChannel) return;

      if (decoded.cc === 0) {
        this.rxBankMsb = decoded.value;
        this.store.appendLog('rx', `Bank MSB ${decoded.value}`, hex);
        return;
      }
      if (decoded.cc === 32) {
        this.rxBankLsb = decoded.value;
        this.store.appendLog('rx', `Bank LSB ${decoded.value}`, hex);
        return;
      }

      const def = this.store.registry.getByCC(decoded.cc);
      if (def) {
        const logicalVal = def.steppedCC
          ? def.min + decodeSteppedCC(decoded.value, def.max - def.min + 1)
          : Math.max(def.min, Math.min(def.max, decoded.value));
        this.store.setNumber(def.id, logicalVal, def.section !== 'pedals');
        const fmt = this.store.registry.formatValue(def, logicalVal);
        this.lastIncomingCC = {
          cc: decoded.cc,
          value: decoded.value,
          paramLabel: `${def.label} (${fmt})`,
          timestamp: Date.now(),
        };
        this.store.appendLog('rx', `${def.label} = ${fmt} (CC#${decoded.cc}=${decoded.value})`, hex);
      } else {
        this.lastIncomingCC = {
          cc: decoded.cc,
          value: decoded.value,
          paramLabel: `Unmapped CC#${decoded.cc}`,
          timestamp: Date.now(),
        };
        this.store.appendLog('rx', `CC#${decoded.cc} = ${decoded.value}`, hex);
      }
      return;
    }

    if (decoded.kind === 'pc') {
      if (decoded.channel !== this.midiChannel) return;
      if (this.rxBankMsb === NORD_BANK_MSB.PROGRAM) {
        const b = Math.min(15, this.rxBankLsb);
        const s = Math.min(24, decoded.program);
        this.store.setNumber('sel.isLive', 0, false);
        this.store.setNumber('sel.programBank', b, false);
        this.store.setNumber('sel.programSlot', s, false);
        this.store.programTitle = this.store.getProgramLabel(b, s);
        this.store.edited = false;
        this.store.appendLog('rx', `Program ${formatProgramSlot(b, s)} · ${this.store.programTitle}`, hex);
      } else if (this.rxBankMsb === NORD_BANK_MSB.LIVE) {
        const liveIdx = midiToLiveSlot(this.rxBankLsb, decoded.program);
        this.store.setNumber('sel.isLive', 1, false);
        this.store.setNumber('sel.liveSlot', liveIdx, false);
        this.store.programTitle = this.store.getLiveLabel(liveIdx);
        this.store.edited = false;
        this.store.appendLog('rx', `Live ${liveIdx + 1}`, hex);
      } else if (this.rxBankMsb === NORD_BANK_MSB.PIANO) {
        const typeIdx = Math.min(5, this.rxBankLsb);
        this.store.setNumber('sel.pianoType', typeIdx, false);
        this.store.setNumber('sel.pianoModel', decoded.program, false);
        this.store.appendLog('rx', `Piano ${PIANO_TYPE_NAMES[typeIdx]} #${decoded.program + 1}`, hex);
      } else if (this.rxBankMsb === NORD_BANK_MSB.SAMPLE) {
        const sampleNum = midiToSampleNumber(this.rxBankLsb, decoded.program);
        this.store.setNumber('sel.sampleNumber', sampleNum, false);
        this.store.appendLog('rx', `Sample #${sampleNum}`, hex);
      }
      return;
    }

    if (decoded.kind === 'note-on') {
      this.store.noteOn(decoded.note);
      this.store.appendLog('rx', `Note On ${formatMidiNote(decoded.note)} vel ${decoded.velocity}`, hex);
      return;
    }

    if (decoded.kind === 'note-off') {
      this.store.noteOff(decoded.note);
    }
  }
}
