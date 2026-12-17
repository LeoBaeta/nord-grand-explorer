import { describe, expect, it } from 'vitest';
import {
  ccToEqDb,
  ccToMidFreqHz,
  eqDbToCc,
  formatSampleDecayRelease,
  getTimbreLabelsForPianoType,
  initSchema,
  midFreqHzToCc,
  PIANO_CATALOG,
  SAMPLE_CATALOG,
} from './index';

describe('Nord Grand parameter schema & formatters', () => {
  const reg = initSchema();

  it('registers all 49 official Nord Grand MIDI CCs from Manual OS v1.6x Appendix p. 25', () => {
    const officialCCs = [
      3, 7, 10, 11,
      33, 34, 35, 40, 49, 50, 51, 52, 53,
      42, 43, 44, 45, 46, 68, 69, 72, 73,
      64, 66, 67,
      82, 83, 84, 85, 86,
      87, 88, 89, 90, 91,
      92, 93, 94, 95, 97,
      100, 117, 118, 119,
      102, 103, 104, 105, 106, 107,
      112, 113, 115, 116,
    ];
    for (const cc of officialCCs) {
      expect(reg.getByCC(cc), `Missing official CC#${cc}`).toBeDefined();
    }
    expect(reg.allWithCC().length).toBe(officialCCs.length);
  });

  it('formats EQ dB, logarithmic Mid Freq (200 Hz–8 kHz), and Sample Decay/Sustain/Release', () => {
    expect(ccToEqDb(64)).toBeCloseTo(0, 1);
    expect(ccToEqDb(127)).toBeCloseTo(15, 1);
    expect(eqDbToCc(0)).toBe(64);

    expect(ccToMidFreqHz(0)).toBeCloseTo(200, 0);
    expect(ccToMidFreqHz(127)).toBeCloseTo(8000, 0);
    expect(midFreqHzToCc(1000)).toBeGreaterThan(40);

    expect(formatSampleDecayRelease(20)).toContain('Dec');
    expect(formatSampleDecayRelease(64)).toBe('Sustain');
    expect(formatSampleDecayRelease(110)).toContain('Rel');
  });

  it('provides context-sensitive Timbre labels for Acoustic, Electric (Dyno), and Clavinet', () => {
    expect(getTimbreLabelsForPianoType(0)).toEqual(['Off', 'Soft', 'Mid', 'Bright']);
    expect(getTimbreLabelsForPianoType(2)).toContain('Dyno 1');
    expect(getTimbreLabelsForPianoType(2)).toContain('Dyno 2');
    expect(getTimbreLabelsForPianoType(3, true)).toHaveLength(8);
  });

  it('supports fuzzy parameter and CC search', () => {
    const byCC = reg.search('cc40');
    expect(byCC[0]?.id).toBe('piano.timbre');

    const byName = reg.search('reverb');
    expect(byName.some((p) => p.id === 'reverb.dryWet')).toBe(true);
    expect(PIANO_CATALOG.length).toBeGreaterThan(25);
    expect(SAMPLE_CATALOG.length).toBeGreaterThan(25);
  });
});
