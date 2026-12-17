import { SvelteMap, SvelteSet } from 'svelte/reactivity';
import { formatProgramSlot } from '../protocol/midi-codec';
import {
  findPianoModel,
  findSampleByNumber,
  getProgramDisplayName,
  LIVE_SLOT_DEFAULTS,
  type ParamRegistry,
} from '../schema';

export interface MidiLogEntry {
  readonly id: number;
  readonly timestamp: number;
  readonly direction: 'tx' | 'rx';
  readonly summary: string;
  readonly hex: string;
}

const MAX_LOG_ENTRIES = 160;
const CUSTOM_NAMES_KEY = 'nord-grand-explorer:custom-names:v1';

interface CustomNamesMap {
  pianos: Record<string, string>; // key: `${typeIndex}:${pc}`
  samples: Record<string, string>; // key: `${sampleNumber}`
  programs: Record<string, string>; // key: `A:11`
}

function loadCustomNames(): CustomNamesMap {
  try {
    if (typeof localStorage === 'undefined') return { pianos: {}, samples: {}, programs: {} };
    const raw = localStorage.getItem(CUSTOM_NAMES_KEY);
    if (!raw) return { pianos: {}, samples: {}, programs: {} };
    const parsed = JSON.parse(raw) as Partial<CustomNamesMap>;
    return {
      pianos: parsed.pianos ?? {},
      samples: parsed.samples ?? {},
      programs: parsed.programs ?? {},
    };
  } catch {
    return { pianos: {}, samples: {}, programs: {} };
  }
}

function saveCustomNames(map: CustomNamesMap): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(CUSTOM_NAMES_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export class PianoStore {
  readonly registry: ParamRegistry;
  readonly values = new SvelteMap<string, number>();
  readonly activeNotes = new SvelteSet<number>();
  readonly midiLog = $state<MidiLogEntry[]>([]);
  customNames = $state<CustomNamesMap>(loadCustomNames());
  edited = $state(false);
  programTitle = $state('Royal Grand 3D');
  private logSeq = 1;

  constructor(registry: ParamRegistry) {
    this.registry = registry;
    this.resetDefaults();
  }

  resetDefaults(): void {
    for (const def of this.registry.all()) {
      this.values.set(def.id, def.defaultValue);
    }
    this.edited = false;
    this.programTitle = 'Royal Grand 3D';
  }

  getNumber(id: string): number {
    const val = this.values.get(id);
    if (val !== undefined) return val;
    const def = this.registry.get(id);
    return def ? def.defaultValue : 0;
  }

  setNumber(id: string, value: number, markEdited = true): void {
    const def = this.registry.get(id);
    const prev = this.values.get(id);
    const clamped = def ? Math.max(def.min, Math.min(def.max, Math.round(value))) : Math.round(value);
    this.values.set(id, clamped);
    if (markEdited && prev !== clamped && def && def.section !== 'selection' && def.section !== 'pedals') {
      this.edited = true;
    }
  }

  applyBatch(entries: Record<string, number>, markEdited = false): void {
    for (const [id, val] of Object.entries(entries)) {
      if (this.registry.get(id)) {
        this.setNumber(id, val, markEdited);
      }
    }
  }

  snapshot(): Record<string, number> {
    const out: Record<string, number> = {};
    for (const def of this.registry.all()) {
      out[def.id] = this.getNumber(def.id);
    }
    return out;
  }

  /** Format the current slot code for the OLED display ("A:11" or "LIVE 1"). */
  get currentSlotLabel(): string {
    if (this.getNumber('sel.isLive') === 1) {
      return `LIVE ${this.getNumber('sel.liveSlot') + 1}`;
    }
    return formatProgramSlot(this.getNumber('sel.programBank'), this.getNumber('sel.programSlot'));
  }

  get activePianoName(): string {
    const typeIdx = this.getNumber('sel.pianoType');
    const pc = this.getNumber('sel.pianoModel');
    const custom = this.customNames.pianos[`${typeIdx}:${pc}`];
    if (custom) return custom;
    const found = findPianoModel(typeIdx, pc);
    return found ? found.name : `Piano #${pc + 1}`;
  }

  get activePianoSize(): string {
    const found = findPianoModel(this.getNumber('sel.pianoType'), this.getNumber('sel.pianoModel'));
    return found ? found.size : 'Custom';
  }

  get activeSampleName(): string {
    const num = this.getNumber('sel.sampleNumber');
    const custom = this.customNames.samples[String(num)];
    if (custom) return custom;
    const found = findSampleByNumber(num);
    return found ? found.name : `Sample #${num}`;
  }

  getProgramLabel(bankIndex: number, slotIndex: number): string {
    const code = formatProgramSlot(bankIndex, slotIndex);
    return this.customNames.programs[code] ?? getProgramDisplayName(bankIndex, slotIndex);
  }

  getLiveLabel(liveIndex: number): string {
    return LIVE_SLOT_DEFAULTS[liveIndex]?.name ?? `Live ${liveIndex + 1}`;
  }

  setCustomPianoName(typeIndex: number, pc: number, name: string): void {
    const trimmed = name.trim();
    const key = `${typeIndex}:${pc}`;
    const next = { ...this.customNames.pianos };
    if (trimmed) next[key] = trimmed;
    else delete next[key];
    this.customNames = { ...this.customNames, pianos: next };
    saveCustomNames(this.customNames);
  }

  setCustomSampleName(sampleNumber: number, name: string): void {
    const trimmed = name.trim();
    const key = String(sampleNumber);
    const next = { ...this.customNames.samples };
    if (trimmed) next[key] = trimmed;
    else delete next[key];
    this.customNames = { ...this.customNames, samples: next };
    saveCustomNames(this.customNames);
  }

  setCustomProgramName(code: string, name: string): void {
    const trimmed = name.trim();
    const next = { ...this.customNames.programs };
    if (trimmed) next[code] = trimmed;
    else delete next[code];
    this.customNames = { ...this.customNames, programs: next };
    saveCustomNames(this.customNames);
  }

  noteOn(note: number): void {
    this.activeNotes.add(note);
  }

  noteOff(note: number): void {
    this.activeNotes.delete(note);
  }

  clearNotes(): void {
    this.activeNotes.clear();
  }

  appendLog(direction: 'tx' | 'rx', summary: string, hex: string): void {
    this.midiLog.push({
      id: this.logSeq++,
      timestamp: Date.now(),
      direction,
      summary,
      hex,
    });
    if (this.midiLog.length > MAX_LOG_ENTRIES) {
      this.midiLog.splice(0, this.midiLog.length - MAX_LOG_ENTRIES);
    }
  }

  clearLog(): void {
    this.midiLog.length = 0;
  }
}
