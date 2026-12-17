import { describe, expect, it } from 'vitest';
import {
  decodeMidiMessage,
  decodeSteppedCC,
  encodeBankProgram,
  encodeCC,
  encodeNoteOff,
  encodeNoteOn,
  encodePanic,
  encodeSteppedCC,
  formatMidiNote,
  formatProgramSlot,
  liveSlotToMidi,
  midiToLiveSlot,
  midiToSampleNumber,
  NORD_BANK_MSB,
  parseProgramSlot,
  sampleNumberToMidi,
} from './midi-codec';

describe('Nord Grand MIDI protocol codec', () => {
  it('formats and parses Program slot notation A:11 .. P:55', () => {
    expect(formatProgramSlot(0, 0)).toBe('A:11');
    expect(formatProgramSlot(0, 4)).toBe('A:15');
    expect(formatProgramSlot(0, 5)).toBe('A:21');
    expect(formatProgramSlot(0, 19)).toBe('A:45');
    expect(formatProgramSlot(15, 24)).toBe('P:55');

    expect(parseProgramSlot('A:45')).toEqual({ bankIndex: 0, slotIndex: 19 });
    expect(parseProgramSlot('P:55')).toEqual({ bankIndex: 15, slotIndex: 24 });
    expect(parseProgramSlot('Z:99')).toBeNull();
  });

  it('maps Live 1..5 to Nord Grand MSB 6, LSB 0..1, PC 0..3', () => {
    expect(liveSlotToMidi(0)).toEqual({ msb: 6, lsb: 0, pc: 0 });
    expect(liveSlotToMidi(3)).toEqual({ msb: 6, lsb: 0, pc: 3 });
    expect(liveSlotToMidi(4)).toEqual({ msb: 6, lsb: 1, pc: 0 });

    for (let i = 0; i < 5; i++) {
      const { lsb, pc } = liveSlotToMidi(i);
      expect(midiToLiveSlot(lsb, pc)).toBe(i);
    }
  });

  it('maps 1-based Sample numbers to MSB 4, LSB (50 per bank), PC 0..49', () => {
    expect(sampleNumberToMidi(1)).toEqual({ msb: 4, lsb: 0, pc: 0 });
    expect(sampleNumberToMidi(50)).toEqual({ msb: 4, lsb: 0, pc: 49 });
    expect(sampleNumberToMidi(51)).toEqual({ msb: 4, lsb: 1, pc: 0 });
    expect(sampleNumberToMidi(158)).toEqual({ msb: 4, lsb: 3, pc: 7 });
    expect(midiToSampleNumber(3, 7)).toBe(158);
  });

  it('encodes Bank Select MSB → LSB → Program Change in strict order', () => {
    const frames = encodeBankProgram(2, NORD_BANK_MSB.PIANO, 2, 5);
    expect(frames).toHaveLength(3);
    expect(decodeMidiMessage(frames[0])).toEqual({ kind: 'cc', channel: 2, cc: 0, value: 3 });
    expect(decodeMidiMessage(frames[1])).toEqual({ kind: 'cc', channel: 2, cc: 32, value: 2 });
    expect(decodeMidiMessage(frames[2])).toEqual({ kind: 'pc', channel: 2, program: 5 });
  });

  it('round-trips stepped CC values across discrete option counts', () => {
    expect(encodeSteppedCC(0, 2)).toBe(0);
    expect(encodeSteppedCC(1, 2)).toBe(127);
    expect(decodeSteppedCC(0, 2)).toBe(0);
    expect(decodeSteppedCC(63, 2)).toBe(0);
    expect(decodeSteppedCC(64, 2)).toBe(1);
    expect(decodeSteppedCC(127, 2)).toBe(1);

    for (const steps of [3, 4, 5, 6, 8]) {
      for (let i = 0; i < steps; i++) {
        const ccVal = encodeSteppedCC(i, steps);
        expect(decodeSteppedCC(ccVal, steps)).toBe(i);
      }
    }
  });

  it('encodes Note On/Off, CC, Panic, and note labels', () => {
    expect(decodeMidiMessage(encodeCC(1, 113, 42))).toEqual({
      kind: 'cc',
      channel: 1,
      cc: 113,
      value: 42,
    });
    expect(decodeMidiMessage(encodeNoteOn(1, 60, 100))).toEqual({
      kind: 'note-on',
      channel: 1,
      note: 60,
      velocity: 100,
    });
    expect(decodeMidiMessage(encodeNoteOff(1, 60))).toEqual({
      kind: 'note-off',
      channel: 1,
      note: 60,
      velocity: 0,
    });
    expect(formatMidiNote(21)).toBe('A0');
    expect(formatMidiNote(60)).toBe('C4');
    expect(formatMidiNote(108)).toBe('C8');
    expect(encodePanic(1)).toHaveLength(5);
  });
});
