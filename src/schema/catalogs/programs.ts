import { formatProgramSlot } from '../../protocol/midi-codec';
import type { FactoryProgramEntry } from '../types';

/**
 * Curated Nord Grand flagship factory programs (Banks A–P, 400 slots total)
 * matching the manual examples (A:11 Royal Grand 3D, A:12 Nefertiti Mk I,
 * A:13 Amber Upright, A:14 Orch Strings, A:45 Studio 80, etc.) with authentic
 * full-panel parameter snapshots for offline Demo Mode and quick stage recall.
 */
export const CURATED_PROGRAMS: readonly FactoryProgramEntry[] = [
  {
    bankIndex: 0, slotIndex: 0, code: 'A:11',
    name: 'Royal Grand 3D',
    category: 'Grand Piano',
    description: 'Flagship binaural Royal Grand 3D XL with String Resonance, Pedal Noise, and subtle Stage Reverb.',
    values: {
      'sel.pianoType': 0, 'sel.pianoModel': 0,
      'piano.enable': 1, 'piano.level': 114, 'piano.timbre': 0, 'piano.kbdTouch': 1, 'piano.acoustics': 1, 'piano.pedalNoise': 1,
      'synth.enable': 0, 'global.kbdSplit': 0,
      'fx1.enable': 0, 'fx2.enable': 0, 'delay.enable': 0, 'eq.enable': 0, 'amp.enable': 0,
      'reverb.enable': 1, 'reverb.type': 1, 'reverb.bright': 0, 'reverb.dryWet': 34,
    },
  },
  {
    bankIndex: 0, slotIndex: 1, code: 'A:12',
    name: 'Nefertiti Mk I',
    category: 'Electric Piano',
    description: 'Vintage 1970 Rhodes Mk I with Dyno 1 bell shimmer, Stereo Auto-Pan, Twin Amp warmth, and Hall Reverb.',
    values: {
      'sel.pianoType': 2, 'sel.pianoModel': 0,
      'piano.enable': 1, 'piano.level': 112, 'piano.timbre': 4, 'piano.kbdTouch': 1, 'piano.acoustics': 2, 'piano.pedalNoise': 0,
      'synth.enable': 0, 'global.kbdSplit': 0,
      'fx1.enable': 1, 'fx1.type': 4, 'fx1.source': 0, 'fx1.rate': 48,
      'fx2.enable': 0, 'delay.enable': 0,
      'eq.enable': 1, 'eq.source': 0, 'eq.bass': 74, 'eq.mid': 58, 'eq.midFreq': 44, 'eq.treble': 78,
      'amp.enable': 1, 'amp.source': 0, 'amp.type': 2, 'amp.drive': 36,
      'reverb.enable': 1, 'reverb.type': 1, 'reverb.bright': 0, 'reverb.dryWet': 40,
    },
  },
  {
    bankIndex: 0, slotIndex: 2, code: 'A:13',
    name: 'Amber Upright',
    category: 'Upright Piano',
    description: 'Warm German Amber Upright XL with Soft Release, gentle Room Reverb, and intimate mid-low warmth.',
    values: {
      'sel.pianoType': 1, 'sel.pianoModel': 0,
      'piano.enable': 1, 'piano.level': 112, 'piano.timbre': 1, 'piano.kbdTouch': 1, 'piano.acoustics': 3, 'piano.pedalNoise': 1,
      'synth.enable': 0, 'global.kbdSplit': 0,
      'fx1.enable': 0, 'fx2.enable': 0, 'delay.enable': 0,
      'eq.enable': 1, 'eq.source': 0, 'eq.bass': 70, 'eq.mid': 62, 'eq.midFreq': 50, 'eq.treble': 58,
      'amp.enable': 0,
      'reverb.enable': 1, 'reverb.type': 0, 'reverb.bright': 0, 'reverb.dryWet': 32,
    },
  },
  {
    bankIndex: 0, slotIndex: 3, code: 'A:14',
    name: 'Orch Strings',
    category: 'Strings',
    description: 'Symphonic Legato Strings layered subtly under White Grand — swell with Control Pedal.',
    values: {
      'sel.pianoType': 0, 'sel.pianoModel': 1, 'sel.sampleNumber': 1,
      'piano.enable': 1, 'piano.level': 102, 'piano.timbre': 0, 'piano.acoustics': 1,
      'synth.enable': 1, 'synth.level': 92, 'synth.attack': 38, 'synth.decayRelease': 88, 'synth.ampDyn': 1, 'synth.filterDyn': 1, 'synth.volPed': 1,
      'global.kbdSplit': 0,
      'fx2.enable': 1, 'fx2.source': 1, 'fx2.type': 3, 'fx2.rate': 36,
      'reverb.enable': 1, 'reverb.type': 2, 'reverb.bright': 0, 'reverb.dryWet': 52,
    },
  },
  {
    bankIndex: 0, slotIndex: 4, code: 'A:15',
    name: 'Clavinet D6 Funk',
    category: 'Clavinet',
    description: 'Clavinet D6 Model C with Treble+Brilliant switches, Velocity Auto-Wah, and Small Tube Amp grit.',
    values: {
      'sel.pianoType': 3, 'sel.pianoModel': 2,
      'piano.enable': 1, 'piano.level': 114, 'piano.timbre': 6, 'piano.kbdTouch': 0, 'piano.acoustics': 0, 'piano.pedalNoise': 0,
      'synth.enable': 0, 'global.kbdSplit': 0,
      'fx1.enable': 1, 'fx1.source': 0, 'fx1.type': 6, 'fx1.rate': 62, 'fx1.ctrlPed': 1,
      'amp.enable': 1, 'amp.source': 0, 'amp.type': 0, 'amp.drive': 52,
      'eq.enable': 1, 'eq.source': 0, 'eq.bass': 70, 'eq.mid': 74, 'eq.midFreq': 66, 'eq.treble': 72,
      'reverb.enable': 1, 'reverb.type': 0, 'reverb.bright': 1, 'reverb.dryWet': 18,
    },
  },
  {
    bankIndex: 0, slotIndex: 5, code: 'A:21',
    name: 'White Grand Concert',
    category: 'Grand Piano',
    description: 'Concert Hall White Grand XL with shimmering Bright Hall Reverb and wide dynamic curve.',
    values: {
      'sel.pianoType': 0, 'sel.pianoModel': 1,
      'piano.enable': 1, 'piano.level': 116, 'piano.timbre': 3, 'piano.kbdTouch': 2, 'piano.acoustics': 3, 'piano.pedalNoise': 1,
      'synth.enable': 0,
      'reverb.enable': 1, 'reverb.type': 2, 'reverb.bright': 1, 'reverb.dryWet': 44,
    },
  },
  {
    bankIndex: 0, slotIndex: 6, code: 'A:22',
    name: 'Velvet Pad & Grand',
    category: 'Piano + Pad',
    description: 'Velvet Grand layered with warm analog Velvet Pad, stereo Chorus 2 on synth, and lush Hall Reverb.',
    values: {
      'sel.pianoType': 0, 'sel.pianoModel': 2, 'sel.sampleNumber': 20,
      'piano.enable': 1, 'piano.level': 112, 'piano.timbre': 1, 'piano.acoustics': 3,
      'synth.enable': 1, 'synth.level': 78, 'synth.attack': 52, 'synth.decayRelease': 98, 'synth.ampDyn': 1, 'synth.filterDyn': 1,
      'fx2.enable': 1, 'fx2.source': 1, 'fx2.type': 4, 'fx2.deep': 1, 'fx2.rate': 32,
      'reverb.enable': 1, 'reverb.type': 2, 'reverb.bright': 0, 'reverb.dryWet': 58,
    },
  },
  {
    bankIndex: 0, slotIndex: 7, code: 'A:23',
    name: 'Mellow Upright',
    category: 'Upright Piano',
    description: 'Intimate felted-character upright with subtle dotted-quarter tape-style delay and deep Hall.',
    values: {
      'sel.pianoType': 1, 'sel.pianoModel': 2,
      'piano.enable': 1, 'piano.level': 108, 'piano.timbre': 1, 'piano.acoustics': 3, 'piano.pedalNoise': 1,
      'synth.enable': 0,
      'delay.enable': 1, 'delay.source': 0, 'delay.dryWet': 26, 'delay.rate': 36, 'delay.feedback': 1,
      'reverb.enable': 1, 'reverb.type': 2, 'reverb.bright': 0, 'reverb.dryWet': 56,
    },
  },
  {
    bankIndex: 0, slotIndex: 8, code: 'A:24',
    name: 'Jazz Trio Split',
    category: 'Split',
    description: 'Left-hand Acoustic Upright Bass split at F3 with right-hand Royal Grand 3D (smooth 6-semitone fade).',
    values: {
      'sel.pianoType': 0, 'sel.pianoModel': 0, 'sel.sampleNumber': 130,
      'piano.enable': 1, 'piano.level': 114, 'piano.acoustics': 1,
      'synth.enable': 1, 'synth.level': 104, 'synth.attack': 0, 'synth.decayRelease': 48, 'synth.sustainPed': 0,
      'global.kbdSplit': 2, 'global.splitPos': 1, 'global.splitWidth': 1,
      'reverb.enable': 1, 'reverb.type': 0, 'reverb.bright': 0, 'reverb.dryWet': 28,
    },
  },
  {
    bankIndex: 0, slotIndex: 9, code: 'A:25',
    name: 'Wurlitzer Tremolo',
    category: 'Electric Piano',
    description: 'Wurlitzer 200A through Small Tube Amp with classic warm Tremolo 2 and mid boost.',
    values: {
      'sel.pianoType': 2, 'sel.pianoModel': 6,
      'piano.enable': 1, 'piano.level': 114, 'piano.timbre': 2, 'piano.acoustics': 2,
      'synth.enable': 0,
      'fx1.enable': 1, 'fx1.source': 0, 'fx1.type': 1, 'fx1.rate': 58,
      'amp.enable': 1, 'amp.source': 0, 'amp.type': 0, 'amp.drive': 48,
      'eq.enable': 1, 'eq.source': 0, 'eq.bass': 68, 'eq.mid': 74, 'eq.midFreq': 52, 'eq.treble': 66,
      'reverb.enable': 1, 'reverb.type': 1, 'reverb.bright': 0, 'reverb.dryWet': 30,
    },
  },
  {
    bankIndex: 0, slotIndex: 10, code: 'A:31',
    name: 'Grand Imperial',
    category: 'Grand Piano',
    description: 'Bösendorfer Imperial Lrg with full sympathetic string resonance and warm concert stage.',
    values: {
      'sel.pianoType': 0, 'sel.pianoModel': 3,
      'piano.enable': 1, 'piano.level': 114, 'piano.timbre': 0, 'piano.acoustics': 1, 'piano.pedalNoise': 1,
      'synth.enable': 0,
      'reverb.enable': 1, 'reverb.type': 2, 'reverb.bright': 0, 'reverb.dryWet': 42,
    },
  },
  {
    bankIndex: 0, slotIndex: 11, code: 'A:32',
    name: 'Ballad EP 1',
    category: 'Electric Piano',
    description: 'Dyno 2 sparkling Suitcase Rhodes with JC Amp, Phaser 1, and Stereo Delay.',
    values: {
      'sel.pianoType': 2, 'sel.pianoModel': 2,
      'piano.enable': 1, 'piano.level': 112, 'piano.timbre': 5, 'piano.acoustics': 2,
      'synth.enable': 0,
      'fx2.enable': 1, 'fx2.source': 0, 'fx2.type': 0, 'fx2.rate': 28,
      'delay.enable': 1, 'delay.source': 0, 'delay.dryWet': 32, 'delay.rate': 48, 'delay.feedback': 1,
      'amp.enable': 1, 'amp.source': 0, 'amp.type': 1, 'amp.drive': 24,
      'reverb.enable': 1, 'reverb.type': 2, 'reverb.bright': 1, 'reverb.dryWet': 46,
    },
  },
  {
    bankIndex: 0, slotIndex: 12, code: 'A:33',
    name: 'Bambino Upright',
    category: 'Upright Piano',
    description: 'Compact vintage Bambino Upright with Punchy Compressor and tight room ambience.',
    values: {
      'sel.pianoType': 1, 'sel.pianoModel': 1,
      'piano.enable': 1, 'piano.level': 114, 'piano.timbre': 2, 'piano.acoustics': 1,
      'synth.enable': 0,
      'amp.enable': 1, 'amp.source': 0, 'amp.type': 4, 'amp.drive': 42,
      'reverb.enable': 1, 'reverb.type': 0, 'reverb.bright': 0, 'reverb.dryWet': 24,
    },
  },
  {
    bankIndex: 0, slotIndex: 13, code: 'A:34',
    name: 'Mellotron Flutes',
    category: 'Mellotron',
    description: 'Classic M400 Mellotron Flutes with Deep Vibe modulation, warm tape Delay, and Hall Reverb.',
    values: {
      'sel.pianoType': 0, 'sel.pianoModel': 0, 'sel.sampleNumber': 35,
      'piano.enable': 0,
      'synth.enable': 1, 'synth.level': 110, 'synth.attack': 18, 'synth.decayRelease': 78, 'synth.ampDyn': 1, 'synth.filterDyn': 0,
      'fx2.enable': 1, 'fx2.source': 1, 'fx2.type': 5, 'fx2.deep': 1, 'fx2.rate': 40,
      'delay.enable': 1, 'delay.source': 1, 'delay.dryWet': 36, 'delay.rate': 42, 'delay.feedback': 2,
      'reverb.enable': 1, 'reverb.type': 2, 'reverb.bright': 0, 'reverb.dryWet': 58,
    },
  },
  {
    bankIndex: 0, slotIndex: 19, code: 'A:45',
    name: 'Studio 80',
    category: 'Piano + Synth',
    description: 'Iconic Manual p.6 showcase: Studio Grand 2 Med layered with Sample #158 Piano80.',
    values: {
      'sel.pianoType': 0, 'sel.pianoModel': 5, 'sel.sampleNumber': 158,
      'piano.enable': 1, 'piano.level': 112, 'piano.timbre': 3, 'piano.acoustics': 1,
      'synth.enable': 1, 'synth.level': 84, 'synth.attack': 20, 'synth.decayRelease': 86, 'synth.ampDyn': 1, 'synth.filterDyn': 1,
      'fx2.enable': 1, 'fx2.source': 1, 'fx2.type': 3, 'fx2.rate': 38,
      'reverb.enable': 1, 'reverb.type': 1, 'reverb.bright': 1, 'reverb.dryWet': 42,
    },
  },
  {
    bankIndex: 1, slotIndex: 0, code: 'B:11',
    name: 'Silver Grand Stage',
    category: 'Grand Piano',
    description: 'Stage-ready Shigeru Kawai Silver Grand with Compressor punch and crisp high-end presence.',
    values: {
      'sel.pianoType': 0, 'sel.pianoModel': 4,
      'piano.enable': 1, 'piano.level': 116, 'piano.timbre': 3, 'piano.acoustics': 1,
      'synth.enable': 0,
      'amp.enable': 1, 'amp.source': 0, 'amp.type': 4, 'amp.drive': 36,
      'eq.enable': 1, 'eq.source': 0, 'eq.bass': 60, 'eq.mid': 68, 'eq.midFreq': 72, 'eq.treble': 72,
      'reverb.enable': 1, 'reverb.type': 1, 'reverb.bright': 1, 'reverb.dryWet': 32,
    },
  },
  {
    bankIndex: 1, slotIndex: 1, code: 'B:12',
    name: 'CP80 80s Chorus',
    category: 'Electric Grand',
    description: 'Electric Grand CP80 bathed in Chorus 2 Deep and rhythmic stereo Delay.',
    values: {
      'sel.pianoType': 0, 'sel.pianoModel': 9,
      'piano.enable': 1, 'piano.level': 112, 'piano.timbre': 3, 'piano.acoustics': 2,
      'synth.enable': 0,
      'fx2.enable': 1, 'fx2.source': 0, 'fx2.type': 4, 'fx2.deep': 1, 'fx2.rate': 42,
      'delay.enable': 1, 'delay.source': 0, 'delay.dryWet': 34, 'delay.rate': 56, 'delay.feedback': 1,
      'reverb.enable': 1, 'reverb.type': 2, 'reverb.bright': 1, 'reverb.dryWet': 44,
    },
  },
  {
    bankIndex: 1, slotIndex: 2, code: 'B:13',
    name: 'Jazz Motor Vibes',
    category: 'Mallet',
    description: 'Jazz Vibraphone with slow classic Effects 1 Tremolo motor and warm Room Reverb.',
    values: {
      'sel.pianoType': 5, 'sel.pianoModel': 1,
      'piano.enable': 1, 'piano.level': 112, 'piano.timbre': 0, 'piano.acoustics': 2,
      'synth.enable': 0,
      'fx1.enable': 1, 'fx1.source': 0, 'fx1.type': 1, 'fx1.rate': 44,
      'reverb.enable': 1, 'reverb.type': 0, 'reverb.bright': 0, 'reverb.dryWet': 38,
    },
  },
];

export const LIVE_SLOT_DEFAULTS: readonly { index: number; name: string; baseCode: string }[] = [
  { index: 0, name: 'Live 1 · Main Concert', baseCode: 'A:11' },
  { index: 1, name: 'Live 2 · Rhodes Stage', baseCode: 'A:12' },
  { index: 2, name: 'Live 3 · Piano + Pad', baseCode: 'A:22' },
  { index: 3, name: 'Live 4 · Split Bass', baseCode: 'A:24' },
  { index: 4, name: 'Live 5 · Wurli Funk', baseCode: 'A:25' },
];

export function findCuratedProgram(
  bankIndex: number,
  slotIndex: number,
): FactoryProgramEntry | undefined {
  return CURATED_PROGRAMS.find((p) => p.bankIndex === bankIndex && p.slotIndex === slotIndex);
}

export function getProgramDisplayName(bankIndex: number, slotIndex: number): string {
  const found = findCuratedProgram(bankIndex, slotIndex);
  return found ? found.name : `Program ${formatProgramSlot(bankIndex, slotIndex)}`;
}
