export type ConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'demo'
  | 'denied'
  | 'unsupported';

export interface MidiPortInfo {
  readonly id: string;
  readonly name: string;
  readonly manufacturer?: string;
}

export type MidiMessageListener = (data: Uint8Array, timestamp: number) => void;
export type PortsChangeListener = (inputs: MidiPortInfo[], outputs: MidiPortInfo[]) => void;

export interface MidiTransport {
  readonly kind: 'web-midi' | 'virtual';
  getStatus(): ConnectionStatus;
  getInputs(): MidiPortInfo[];
  getOutputs(): MidiPortInfo[];
  getSelectedInputId(): string | null;
  getSelectedOutputId(): string | null;
  connect(preferredInputId?: string, preferredOutputId?: string): Promise<void>;
  disconnect(): void;
  send(message: Uint8Array): void;
  onMessage(listener: MidiMessageListener): () => void;
  onPortsChange(listener: PortsChangeListener): () => void;
}
