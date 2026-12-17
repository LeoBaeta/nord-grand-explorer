import type {
  ConnectionStatus,
  MidiMessageListener,
  MidiPortInfo,
  MidiTransport,
  PortsChangeListener,
} from './transport';

/**
 * Browser Web MIDI API adapter with automatic "Nord Grand" USB MIDI detection
 * and live USB hot-plug tracking.
 *
 * Unlike SysEx-only synths, the Nord Grand uses standard MIDI CC, Bank Select,
 * and Program Change messages, so standard Web MIDI access works cleanly across
 * Chromium browsers without needing elevated SysEx permissions.
 */
export class WebMidiTransport implements MidiTransport {
  readonly kind = 'web-midi' as const;
  private access: MIDIAccess | null = null;
  private selectedInput: MIDIInput | null = null;
  private selectedOutput: MIDIOutput | null = null;
  private status: ConnectionStatus = 'disconnected';
  private readonly messageListeners = new Set<MidiMessageListener>();
  private readonly portListeners = new Set<PortsChangeListener>();

  static isSupported(): boolean {
    return typeof navigator !== 'undefined' && typeof navigator.requestMIDIAccess === 'function';
  }

  getStatus(): ConnectionStatus {
    return this.status;
  }

  getInputs(): MidiPortInfo[] {
    if (!this.access) return [];
    const list: MidiPortInfo[] = [];
    this.access.inputs.forEach((p) => {
      list.push({
        id: p.id,
        name: p.name ?? p.id,
        manufacturer: p.manufacturer ?? undefined,
      });
    });
    return list;
  }

  getOutputs(): MidiPortInfo[] {
    if (!this.access) return [];
    const list: MidiPortInfo[] = [];
    this.access.outputs.forEach((p) => {
      list.push({
        id: p.id,
        name: p.name ?? p.id,
        manufacturer: p.manufacturer ?? undefined,
      });
    });
    return list;
  }

  getSelectedInputId(): string | null {
    return this.selectedInput?.id ?? null;
  }

  getSelectedOutputId(): string | null {
    return this.selectedOutput?.id ?? null;
  }

  async connect(preferredInputId?: string, preferredOutputId?: string): Promise<void> {
    if (!WebMidiTransport.isSupported()) {
      this.status = 'unsupported';
      throw new Error(
        'Web MIDI API is not available in this browser (use Chrome, Chromium, Edge, or Brave).',
      );
    }

    this.status = 'connecting';
    try {
      if (!this.access) {
        this.access = await navigator.requestMIDIAccess({ sysex: false });
        this.access.onstatechange = () => this.handleStateChange();
      }
    } catch (err) {
      this.status = 'denied';
      throw err;
    }

    this.bindPorts(preferredInputId, preferredOutputId);
  }

  disconnect(): void {
    if (this.selectedInput) {
      this.selectedInput.onmidimessage = null;
      this.selectedInput = null;
    }
    this.selectedOutput = null;
    this.status = 'disconnected';
  }

  send(message: Uint8Array): void {
    if (!this.selectedOutput) return;
    this.selectedOutput.send(message);
  }

  onMessage(listener: MidiMessageListener): () => void {
    this.messageListeners.add(listener);
    return () => this.messageListeners.delete(listener);
  }

  onPortsChange(listener: PortsChangeListener): () => void {
    this.portListeners.add(listener);
    return () => this.portListeners.delete(listener);
  }

  private bindPorts(preferredInputId?: string, preferredOutputId?: string): void {
    if (!this.access) return;

    if (this.selectedInput) {
      this.selectedInput.onmidimessage = null;
    }

    const inputs = Array.from(this.access.inputs.values());
    const outputs = Array.from(this.access.outputs.values());

    this.selectedInput =
      (preferredInputId ? inputs.find((p) => p.id === preferredInputId) : undefined) ??
      findPreferredNordGrandPort(inputs) ??
      null;

    this.selectedOutput =
      (preferredOutputId ? outputs.find((p) => p.id === preferredOutputId) : undefined) ??
      findPreferredNordGrandPort(outputs) ??
      null;

    if (this.selectedInput) {
      this.selectedInput.onmidimessage = (ev: MIDIMessageEvent) => {
        if (!ev.data) return;
        const data = new Uint8Array(ev.data.buffer, ev.data.byteOffset, ev.data.byteLength);
        const ts = ev.timeStamp || performance.now();
        for (const listener of this.messageListeners) {
          listener(data, ts);
        }
      };
    }

    this.status = this.selectedInput || this.selectedOutput ? 'connected' : 'disconnected';
  }

  private handleStateChange(): void {
    const inputs = this.getInputs();
    const outputs = this.getOutputs();
    for (const listener of this.portListeners) {
      listener(inputs, outputs);
    }

    const inputStillPresent =
      this.selectedInput && this.access?.inputs.has(this.selectedInput.id);
    const outputStillPresent =
      this.selectedOutput && this.access?.outputs.has(this.selectedOutput.id);

    if (!inputStillPresent || !outputStillPresent) {
      this.bindPorts();
    }
  }
}

/**
 * Prefer ports matching "Nord Grand" or "Clavia" over generic MIDI interfaces.
 */
export function findPreferredNordGrandPort<
  T extends { name?: string | null; manufacturer?: string | null },
>(ports: readonly T[]): T | undefined {
  const exactGrand = ports.find((p) => /nord\s*grand/i.test(p.name ?? ''));
  if (exactGrand) return exactGrand;
  const anyNord = ports.find(
    (p) => /nord/i.test(p.name ?? '') || /clavia/i.test(p.manufacturer ?? ''),
  );
  if (anyNord) return anyNord;
  return undefined;
}
