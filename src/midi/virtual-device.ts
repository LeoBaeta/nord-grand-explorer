import {
  decodeMidiMessage,
  encodeCC,
  encodeSteppedCC,
  midiToLiveSlot,
  midiToSampleNumber,
  NORD_BANK_MSB,
} from '../protocol/midi-codec';
import { CURATED_PROGRAMS, LIVE_SLOT_DEFAULTS, type ParamRegistry } from '../schema';
import type {
  ConnectionStatus,
  MidiMessageListener,
  MidiPortInfo,
  MidiTransport,
  PortsChangeListener,
} from './transport';

/**
 * In-memory Virtual Nord Grand responder for offline Demo Mode and automated tests.
 *
 * Tracks Bank Select MSB/LSB, Program/Live/Piano/Sample selection, and all 49 CCs.
 * When a Program or Live slot is selected via Bank Select + Program Change,
 * it echoes the stored program's CC state back to listeners just like recalling
 * a preset snapshot, enabling seamless offline exploration.
 */
export class VirtualNordGrand implements MidiTransport {
  readonly kind = 'virtual' as const;
  private readonly registry: ParamRegistry;
  private readonly messageListeners = new Set<MidiMessageListener>();
  private readonly portListeners = new Set<PortsChangeListener>();
  private lastMsb = 0;
  private lastLsb = 0;
  private readonly liveMemory = new Map<number, Record<string, number>>();
  private readonly ccState = new Map<number, number>();
  private activeLiveSlot: number | null = null;
  private channel = 1;

  constructor(registry: ParamRegistry) {
    this.registry = registry;
    this.resetDefaults();
  }

  resetDefaults(): void {
    this.ccState.clear();
    for (const def of this.registry.allWithCC()) {
      const ccVal = def.steppedCC
        ? encodeSteppedCC(def.defaultValue - def.min, def.max - def.min + 1)
        : def.defaultValue;
      this.ccState.set(def.cc!, ccVal);
    }

    // Seed Live 1-5 from curated presets
    this.liveMemory.clear();
    for (const live of LIVE_SLOT_DEFAULTS) {
      const base = CURATED_PROGRAMS.find((p) => p.code === live.baseCode);
      this.liveMemory.set(live.index, { ...(base?.values ?? {}) });
    }
  }

  setChannel(ch: number): void {
    this.channel = Math.max(1, Math.min(16, Math.round(ch)));
  }

  getStatus(): ConnectionStatus {
    return 'demo';
  }

  getInputs(): MidiPortInfo[] {
    return [{ id: 'virtual-nord-grand-in', name: 'Virtual Nord Grand (Demo)', manufacturer: 'Clavia (Simulated)' }];
  }

  getOutputs(): MidiPortInfo[] {
    return [{ id: 'virtual-nord-grand-out', name: 'Virtual Nord Grand (Demo)', manufacturer: 'Clavia (Simulated)' }];
  }

  getSelectedInputId(): string | null {
    return 'virtual-nord-grand-in';
  }

  getSelectedOutputId(): string | null {
    return 'virtual-nord-grand-out';
  }

  async connect(): Promise<void> {
    // Always ready in demo mode
  }

  disconnect(): void {
    // No-op for virtual device
  }

  send(message: Uint8Array): void {
    const decoded = decodeMidiMessage(message);
    if (decoded.kind === 'cc') {
      if (decoded.cc === 0) {
        this.lastMsb = decoded.value;
        return;
      }
      if (decoded.cc === 32) {
        this.lastLsb = decoded.value;
        return;
      }
      this.ccState.set(decoded.cc, decoded.value);

      // Auto-save edits when in Live Mode (just like real Nord Grand!)
      if (this.activeLiveSlot !== null) {
        const def = this.registry.getByCC(decoded.cc);
        if (def) {
          const liveVals = this.liveMemory.get(this.activeLiveSlot) ?? {};
          liveVals[def.id] = decoded.value;
          this.liveMemory.set(this.activeLiveSlot, liveVals);
        }
      }
      return;
    }

    if (decoded.kind === 'pc') {
      this.handleProgramChange(decoded.channel, decoded.program);
    }
  }

  onMessage(listener: MidiMessageListener): () => void {
    this.messageListeners.add(listener);
    return () => this.messageListeners.delete(listener);
  }

  onPortsChange(listener: PortsChangeListener): () => void {
    this.portListeners.add(listener);
    return () => this.portListeners.delete(listener);
  }

  getCurrentCC(cc: number): number | undefined {
    return this.ccState.get(cc);
  }

  /** Simulate a physical knob turn or button press on the Nord Grand front panel. */
  simulateIncoming(bytes: Uint8Array): void {
    const ts = typeof performance !== 'undefined' ? performance.now() : Date.now();
    for (const listener of this.messageListeners) {
      listener(bytes, ts);
    }
  }

  private handleProgramChange(ch: number, pc: number): void {
    if (this.lastMsb === NORD_BANK_MSB.PROGRAM) {
      this.activeLiveSlot = null;
      const curated = CURATED_PROGRAMS.find(
        (p) => p.bankIndex === this.lastLsb && p.slotIndex === pc,
      );
      if (curated) {
        this.emitParamSnapshot(ch, curated.values);
      }
      return;
    }

    if (this.lastMsb === NORD_BANK_MSB.LIVE) {
      const slot = midiToLiveSlot(this.lastLsb, pc);
      this.activeLiveSlot = slot;
      const vals = this.liveMemory.get(slot);
      if (vals) {
        this.emitParamSnapshot(ch, vals);
      }
      return;
    }

    if (this.lastMsb === NORD_BANK_MSB.SAMPLE) {
      // Nothing extra required — sample slot tracked by store
      void midiToSampleNumber(this.lastLsb, pc);
    }
  }

  private emitParamSnapshot(ch: number, overrides: Record<string, number>): void {
    const useChannel = ch || this.channel;
    for (const def of this.registry.allWithCC()) {
      if (def.section === 'pedals' || def.section === 'global') {
        if (!(def.id in overrides)) continue;
      }
      const val = overrides[def.id] ?? def.defaultValue;
      const ccVal = def.steppedCC
        ? encodeSteppedCC(val - def.min, def.max - def.min + 1)
        : val;
      this.ccState.set(def.cc!, ccVal);
      this.simulateIncoming(encodeCC(useChannel, def.cc!, ccVal));
    }
  }
}
