/**
 * Human-readable musical formatters tailored to Nord Grand panel legends (OS v1.6x).
 */

export function formatLevel(v: number): string {
  return ((v / 127) * 10).toFixed(1);
}

export function formatPercent(v: number): string {
  return `${Math.round((v / 127) * 100)}%`;
}

export function formatPan(v: number): string {
  const delta = v - 64;
  if (Math.abs(delta) <= 1) return 'C';
  return delta < 0 ? `L${Math.abs(delta)}` : `R${delta}`;
}

/** 3-Band EQ Gain: ±15 dB (Manual p. 18). */
export function formatEqGain(v: number): string {
  const db = ((v - 64) / 63) * 15;
  if (Math.abs(db) < 0.15) return '0.0 dB';
  return `${db > 0 ? '+' : ''}${db.toFixed(1)} dB`;
}

/** Convert 0..127 CC to EQ gain in dB (-15..+15). */
export function ccToEqDb(v: number): number {
  return Math.max(-15, Math.min(15, ((v - 64) / 63) * 15));
}

/** Convert dB (-15..+15) to 0..127 CC. */
export function eqDbToCc(db: number): number {
  return Math.max(0, Math.min(127, Math.round(64 + (db / 15) * 63)));
}

/** EQ Mid Frequency: 200 Hz to 8.0 kHz logarithmic (Manual p. 18). */
export function ccToMidFreqHz(v: number): number {
  const norm = Math.max(0, Math.min(1, v / 127));
  return 200 * Math.pow(40, norm); // 200 * 40 = 8000 Hz
}

export function midFreqHzToCc(hz: number): number {
  const clamped = Math.max(200, Math.min(8000, hz));
  const norm = Math.log(clamped / 200) / Math.log(40);
  return Math.max(0, Math.min(127, Math.round(norm * 127)));
}

export function formatEqMidFreq(v: number): string {
  const hz = ccToMidFreqHz(v);
  return hz >= 1000 ? `${(hz / 1000).toFixed(2)} kHz` : `${Math.round(hz)} Hz`;
}

/** Modulation rate for Effects 1 & Effects 2. */
export function formatModRate(v: number): string {
  const norm = v / 127;
  const hz = 0.1 * Math.pow(120, norm);
  return hz >= 10 ? `${hz.toFixed(1)} Hz` : `${hz.toFixed(2)} Hz`;
}

/** Delay Tempo / Rate: 40–240 BPM & ms readout (Manual p. 18). */
export function ccToDelayBpm(v: number): number {
  return Math.round(40 + (v / 127) * 200);
}

export function bpmToDelayCc(bpm: number): number {
  const clamped = Math.max(40, Math.min(240, bpm));
  return Math.max(0, Math.min(127, Math.round(((clamped - 40) / 200) * 127)));
}

export function formatDelayTempo(v: number): string {
  const bpm = ccToDelayBpm(v);
  const ms = Math.round(60000 / bpm);
  return `${bpm} BPM (${ms} ms)`;
}

/** Sample Synth Attack: 0 ms .. 2.5 s (Manual p. 13). */
export function formatSampleAttack(v: number): string {
  if (v <= 1) return 'Fast';
  const norm = v / 127;
  const ms = Math.round(2500 * Math.pow(norm, 2.2));
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)} s` : `${ms} ms`;
}

/**
 * Sample Synth Decay/Release (Manual p. 13):
 * 0..61 = Decay, 62..66 = Sustain (12 o'clock), 67..127 = Release tail.
 */
export function formatSampleDecayRelease(v: number): string {
  if (v >= 62 && v <= 66) return 'Sustain';
  if (v < 62) {
    const pct = Math.round(((62 - v) / 62) * 100);
    return `Dec ${pct}%`;
  }
  const pct = Math.round(((v - 66) / 61) * 100);
  return `Rel ${pct}%`;
}

export const ACOUSTIC_TIMBRE_LABELS = ['Off', 'Soft', 'Mid', 'Bright'] as const;
export const ELECTRIC_TIMBRE_LABELS = ['Off', 'Soft', 'Mid', 'Bright', 'Dyno 1', 'Dyno 2'] as const;
export const CLAV_TIMBRE_LABELS = [
  'Off',
  'Soft',
  'Treble',
  'Soft+Treble',
  'Brilliant',
  'Soft+Brill',
  'Treble+Brill',
  'All EQ',
] as const;

export function getTimbreLabelsForPianoType(
  typeIndex: number,
  isClavinet?: boolean,
): readonly string[] {
  if (typeIndex === 2) return ELECTRIC_TIMBRE_LABELS;
  if (typeIndex === 3 && isClavinet !== false) return CLAV_TIMBRE_LABELS;
  return ACOUSTIC_TIMBRE_LABELS;
}
