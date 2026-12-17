/**
 * Clavia Nord Grand MIDI protocol codec (OS v1.6x User Manual pp. 20 & 25).
 *
 * The Nord Grand communicates over standard bidirectional MIDI on a single
 * Global MIDI Channel (1–16, default 1):
 * - Bank Select MSB (CC#0) + LSB (CC#32) + Program Change for Program, Piano, Sample, and Live slots
 * - 49 front-panel & pedal MIDI Control Change (CC) messages
 * - Note On / Note Off + Panic (All Notes Off + pedal reset)
 */

export const NORD_BANK_MSB = {
  PROGRAM: 0,
  PIANO: 3,
  SAMPLE: 4,
  LIVE: 6,
} as const;

export type NordBankKind = 'program' | 'piano' | 'sample' | 'live';

export const BANK_LETTERS = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H',
  'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P',
] as const;

export const PIANO_TYPE_NAMES = [
  'Grand',
  'Upright',
  'Electric',
  'Clav/Hps',
  'Digital',
  'Misc',
] as const;

export type PianoTypeIndex = 0 | 1 | 2 | 3 | 4 | 5;

export function clampMidi7(v: number): number {
  return Math.max(0, Math.min(127, Math.round(v)));
}

export function clampChannel(ch: number): number {
  return Math.max(1, Math.min(16, Math.round(ch)));
}

/** Encode a MIDI Control Change message (3 bytes: 0xB0|ch, cc, value). */
export function encodeCC(channel: number, cc: number, value: number): Uint8Array {
  const ch = clampChannel(channel) - 1;
  return new Uint8Array([0xb0 | ch, clampMidi7(cc), clampMidi7(value)]);
}

/** Encode a MIDI Program Change message (2 bytes: 0xC0|ch, pc). */
export function encodeProgramChange(channel: number, pc: number): Uint8Array {
  const ch = clampChannel(channel) - 1;
  return new Uint8Array([0xc0 | ch, clampMidi7(pc)]);
}

/**
 * Encode a complete Nord Grand Bank Select + Program Change triplet in strict order:
 * 1. CC#0 (Bank MSB)
 * 2. CC#32 (Bank LSB)
 * 3. Program Change
 */
export function encodeBankProgram(
  channel: number,
  msb: number,
  lsb: number,
  pc: number,
): Uint8Array[] {
  return [
    encodeCC(channel, 0, msb),
    encodeCC(channel, 32, lsb),
    encodeProgramChange(channel, pc),
  ];
}

/** Encode Note On (velocity 1..127). */
export function encodeNoteOn(channel: number, note: number, velocity = 96): Uint8Array {
  const ch = clampChannel(channel) - 1;
  return new Uint8Array([0x90 | ch, clampMidi7(note), Math.max(1, clampMidi7(velocity))]);
}

/** Encode Note Off. */
export function encodeNoteOff(channel: number, note: number): Uint8Array {
  const ch = clampChannel(channel) - 1;
  return new Uint8Array([0x80 | ch, clampMidi7(note), 0]);
}

/** Encode Nord Grand Panic sequence: All Notes Off + Sustain/Sostenuto/Soft pedal reset. */
export function encodePanic(channel: number): Uint8Array[] {
  return [
    encodeCC(channel, 64, 0),
    encodeCC(channel, 66, 0),
    encodeCC(channel, 67, 0),
    encodeCC(channel, 123, 0),
    encodeCC(channel, 120, 0),
  ];
}

/** Format a Program slot (bank 0..15, slot 0..24) as Nord notation "A:11" .. "P:55". */
export function formatProgramSlot(bankIndex: number, slotIndex: number): string {
  const b = Math.max(0, Math.min(15, Math.floor(bankIndex)));
  const s = Math.max(0, Math.min(24, Math.floor(slotIndex)));
  const page = Math.floor(s / 5) + 1;
  const num = (s % 5) + 1;
  return `${BANK_LETTERS[b]}:${page}${num}`;
}

/** Parse Nord notation "A:45" into { bankIndex: 0, slotIndex: 19 }. */
export function parseProgramSlot(code: string): { bankIndex: number; slotIndex: number } | null {
  const match = /^([A-P]):([1-5])([1-5])$/i.exec(code.trim());
  if (!match) return null;
  const bankIndex = BANK_LETTERS.indexOf(match[1].toUpperCase() as (typeof BANK_LETTERS)[number]);
  if (bankIndex < 0) return null;
  const page = Number(match[2]) - 1;
  const num = Number(match[3]) - 1;
  return { bankIndex, slotIndex: page * 5 + num };
}

/** Convert Live slot index (0..4 => Live 1..5) to Nord Bank Select + PC (MSB 6, LSB 0..1, PC 0..3). */
export function liveSlotToMidi(liveIndex: number): { msb: number; lsb: number; pc: number } {
  const idx = Math.max(0, Math.min(4, Math.floor(liveIndex)));
  return {
    msb: NORD_BANK_MSB.LIVE,
    lsb: Math.floor(idx / 4),
    pc: idx % 4,
  };
}

/** Convert MIDI Live LSB/PC back to Live slot index 0..4. */
export function midiToLiveSlot(lsb: number, pc: number): number {
  return Math.max(0, Math.min(4, lsb * 4 + pc));
}

/** Convert 1-based Sample number (1..400) to Nord Bank Select + PC (MSB 4, LSB = floor((n-1)/50), PC = (n-1)%50). */
export function sampleNumberToMidi(sampleNumber: number): { msb: number; lsb: number; pc: number } {
  const zeroBased = Math.max(0, Math.floor(sampleNumber) - 1);
  return {
    msb: NORD_BANK_MSB.SAMPLE,
    lsb: Math.min(127, Math.floor(zeroBased / 50)),
    pc: zeroBased % 50,
  };
}

/** Convert MIDI Sample LSB/PC back to 1-based Sample number. */
export function midiToSampleNumber(lsb: number, pc: number): number {
  return lsb * 50 + pc + 1;
}

/**
 * Encode a discrete option index (0 .. stepCount-1) to a 7-bit MIDI CC value (0..127).
 * Uses Clavia Nord's evenly distributed 0..127 stepping (boolean: 0 / 127).
 */
export function encodeSteppedCC(stepIndex: number, stepCount: number): number {
  if (stepCount <= 1) return 0;
  const clamped = Math.max(0, Math.min(stepCount - 1, Math.round(stepIndex)));
  if (stepCount === 2) return clamped === 0 ? 0 : 127;
  return Math.round((clamped * 127) / (stepCount - 1));
}

/** Decode a 7-bit MIDI CC value (0..127) back to a discrete option index (0 .. stepCount-1). */
export function decodeSteppedCC(ccValue: number, stepCount: number): number {
  if (stepCount <= 1) return 0;
  const v = clampMidi7(ccValue);
  if (stepCount === 2) return v >= 64 ? 1 : 0;
  return Math.max(0, Math.min(stepCount - 1, Math.round((v / 127) * (stepCount - 1))));
}

export type DecodedMidiMessage =
  | { kind: 'cc'; channel: number; cc: number; value: number }
  | { kind: 'pc'; channel: number; program: number }
  | { kind: 'note-on'; channel: number; note: number; velocity: number }
  | { kind: 'note-off'; channel: number; note: number; velocity: number }
  | { kind: 'pitch-bend'; channel: number; value: number }
  | { kind: 'sysex'; length: number }
  | { kind: 'other'; status: number };

export function decodeMidiMessage(bytes: Uint8Array): DecodedMidiMessage {
  if (bytes.length === 0) return { kind: 'other', status: 0 };
  const status = bytes[0];
  if (status === 0xf0) return { kind: 'sysex', length: bytes.length };

  const type = status & 0xf0;
  const channel = (status & 0x0f) + 1;

  if (type === 0xb0 && bytes.length >= 3) {
    return { kind: 'cc', channel, cc: bytes[1] & 0x7f, value: bytes[2] & 0x7f };
  }
  if (type === 0xc0 && bytes.length >= 2) {
    return { kind: 'pc', channel, program: bytes[1] & 0x7f };
  }
  if (type === 0x90 && bytes.length >= 3) {
    const vel = bytes[2] & 0x7f;
    if (vel === 0) return { kind: 'note-off', channel, note: bytes[1] & 0x7f, velocity: 0 };
    return { kind: 'note-on', channel, note: bytes[1] & 0x7f, velocity: vel };
  }
  if (type === 0x80 && bytes.length >= 3) {
    return { kind: 'note-off', channel, note: bytes[1] & 0x7f, velocity: bytes[2] & 0x7f };
  }
  if (type === 0xe0 && bytes.length >= 3) {
    const val = ((bytes[2] & 0x7f) << 7) | (bytes[1] & 0x7f);
    return { kind: 'pitch-bend', channel, value: val - 8192 };
  }
  return { kind: 'other', status };
}

export function formatHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
    .join(' ');
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

export function formatMidiNote(note: number): string {
  const n = clampMidi7(note);
  const octave = Math.floor(n / 12) - 1;
  return `${NOTE_NAMES[n % 12]}${octave}`;
}
