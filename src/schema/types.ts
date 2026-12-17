export type ViewId = 'program' | 'piano' | 'synth' | 'effects' | 'librarian' | 'system';

export type ParamSection =
  | 'global'
  | 'piano'
  | 'synth'
  | 'fx1'
  | 'fx2'
  | 'delay'
  | 'eq'
  | 'amp'
  | 'reverb'
  | 'pedals'
  | 'selection';

export type ParamKind = 'range' | 'enum' | 'bool';

export interface ParamDef {
  readonly id: string;
  readonly label: string;
  readonly shortLabel?: string;
  readonly section: ParamSection;
  readonly view: ViewId;
  readonly layer: 1 | 2;
  readonly kind: ParamKind;
  /** Official Nord Grand MIDI CC number (Manual OS v1.6x Appendix p. 25). Undefined for local/UI-only state. */
  readonly cc?: number;
  readonly min: number;
  readonly max: number;
  readonly defaultValue: number;
  readonly bipolar?: boolean;
  readonly enumLabels?: readonly string[];
  /** When true, discrete enum/bool values are scaled across 0..127 on MIDI CC TX/RX. */
  readonly steppedCC?: boolean;
  readonly format?: (value: number) => string;
  readonly randomizable?: boolean;
  readonly description?: string;
}

export interface PianoModelEntry {
  readonly typeIndex: 0 | 1 | 2 | 3 | 4 | 5;
  readonly typeName: 'Grand' | 'Upright' | 'Electric' | 'Clav/Hps' | 'Digital' | 'Misc';
  readonly pc: number;
  readonly name: string;
  readonly size: 'XL' | 'Lrg' | 'Med' | 'Sml';
  readonly supportsStringRes: boolean;
  readonly supportsSoftRelease: boolean;
  readonly supportsDyno?: boolean;
  readonly isClavinet?: boolean;
  readonly character: string;
}

export interface SampleEntry {
  readonly number: number; // 1-based Sample memory slot
  readonly category: string;
  readonly name: string;
  readonly character: string;
  readonly defaultAttack: number;
  readonly defaultDecayRelease: number;
  readonly defaultAmpDyn: number;
  readonly defaultFilterDyn: number;
}

export interface FactoryProgramEntry {
  readonly bankIndex: number; // 0..15 (A..P)
  readonly slotIndex: number; // 0..24 (11..55)
  readonly code: string; // e.g. "A:11"
  readonly name: string;
  readonly category: string;
  readonly description: string;
  /** Partial parameter overrides over defaults for Demo Mode & quick recall */
  readonly values: Record<string, number>;
}
