import type { SampleEntry } from '../types';

/**
 * Curated Nord Sample Library 3.0 catalog for the Nord Grand Sample Synth section
 * (Bank MSB = 4, Bank LSB = floor((number-1)/50), PC = (number-1)%50).
 */
export const SAMPLE_CATEGORIES = [
  'All',
  'String Ens',
  'Solo Strings',
  'Synth Pad',
  'Mellotron',
  'Choir',
  'Brass',
  'Woodwinds',
  'Synth Lead',
  'Organ',
  'Plucked',
  'Bass',
] as const;

export const SAMPLE_CATALOG: readonly SampleEntry[] = [
  // String Ensemble
  { number: 1, category: 'String Ens', name: 'OrchStrings Leg HiVib', character: 'Lush symphonic legato string ensemble with expressive vibrato', defaultAttack: 34, defaultDecayRelease: 84, defaultAmpDyn: 1, defaultFilterDyn: 1 },
  { number: 2, category: 'String Ens', name: 'OrchStrings Marc HiVib', character: 'Articulate marcato orchestral strings for dramatic swells', defaultAttack: 14, defaultDecayRelease: 76, defaultAmpDyn: 1, defaultFilterDyn: 1 },
  { number: 3, category: 'String Ens', name: 'OrchStrings Tremolo', character: 'Cinematic tremolo bow tension across full string section', defaultAttack: 24, defaultDecayRelease: 82, defaultAmpDyn: 1, defaultFilterDyn: 1 },
  { number: 4, category: 'String Ens', name: 'OrchStrings Pizzicato', character: 'Crisp plucked orchestral strings for rhythmic interplay', defaultAttack: 0, defaultDecayRelease: 48, defaultAmpDyn: 1, defaultFilterDyn: 0 },
  { number: 5, category: 'String Ens', name: 'ChamberStr Legato', character: 'Intimate chamber string quartet/octet for piano layering', defaultAttack: 28, defaultDecayRelease: 82, defaultAmpDyn: 1, defaultFilterDyn: 1 },
  { number: 6, category: 'String Ens', name: 'Warm Tape Strings', character: 'Vintage analog string machine with silky chorus patina', defaultAttack: 42, defaultDecayRelease: 88, defaultAmpDyn: 1, defaultFilterDyn: 1 },

  // Solo Strings
  { number: 12, category: 'Solo Strings', name: 'Solo Violin Vib', character: 'Expressive solo concert violin with natural bow vibrato', defaultAttack: 22, defaultDecayRelease: 74, defaultAmpDyn: 1, defaultFilterDyn: 1 },
  { number: 13, category: 'Solo Strings', name: 'Solo Cello Expressive', character: 'Deep, singing solo cello ideal for lower-register splits', defaultAttack: 26, defaultDecayRelease: 78, defaultAmpDyn: 1, defaultFilterDyn: 1 },

  // Synth Pad
  { number: 20, category: 'Synth Pad', name: 'Velvet Analog Pad', character: 'Warm OB/Prophet-style poly pad designed to hug grand pianos', defaultAttack: 48, defaultDecayRelease: 96, defaultAmpDyn: 1, defaultFilterDyn: 1 },
  { number: 21, category: 'Synth Pad', name: 'Warm Sweep Pad', character: 'Slow-blooming harmonic pad with velocity filter opening', defaultAttack: 62, defaultDecayRelease: 102, defaultAmpDyn: 1, defaultFilterDyn: 1 },
  { number: 22, category: 'Synth Pad', name: 'Glass Shimmer Pad', character: 'Airy crystalline shimmer pad for ambient worship & soundtrack', defaultAttack: 54, defaultDecayRelease: 108, defaultAmpDyn: 1, defaultFilterDyn: 0 },
  { number: 23, category: 'Synth Pad', name: 'JP-8 Warm Strings', character: 'Classic 80s analog poly string pad', defaultAttack: 32, defaultDecayRelease: 90, defaultAmpDyn: 1, defaultFilterDyn: 1 },
  { number: 24, category: 'Synth Pad', name: 'Dark Cinema Drone', character: 'Low-mid brooding analog pad with long sustain tail', defaultAttack: 68, defaultDecayRelease: 112, defaultAmpDyn: 1, defaultFilterDyn: 1 },

  // Mellotron & Chamberlin (signature Nord Grand feature!)
  { number: 35, category: 'Mellotron', name: 'Mellotron M400 Flutes', character: 'Legendary Strawberry Fields tape flutes — breathy & nostalgic', defaultAttack: 16, defaultDecayRelease: 72, defaultAmpDyn: 1, defaultFilterDyn: 0 },
  { number: 36, category: 'Mellotron', name: 'Mellotron 3 Violins', character: 'Iconic lo-fi tape strings from the classic M400', defaultAttack: 22, defaultDecayRelease: 74, defaultAmpDyn: 1, defaultFilterDyn: 0 },
  { number: 37, category: 'Mellotron', name: 'Mellotron 8-Voice Choir', character: 'Haunting vintage tape choir with unmistakable flutter', defaultAttack: 30, defaultDecayRelease: 80, defaultAmpDyn: 1, defaultFilterDyn: 0 },
  { number: 38, category: 'Mellotron', name: 'Chamberlin Strings', character: 'Pre-Mellotron 1960s tape strings with warm analog grit', defaultAttack: 24, defaultDecayRelease: 76, defaultAmpDyn: 1, defaultFilterDyn: 0 },

  // Choir
  { number: 48, category: 'Choir', name: 'Mixed Choir Aah', character: 'Rich studio vocal ensemble on open "Aah" vowel', defaultAttack: 40, defaultDecayRelease: 90, defaultAmpDyn: 1, defaultFilterDyn: 1 },
  { number: 49, category: 'Choir', name: 'Soft Choir Ooh', character: 'Subtle, dark "Ooh" vocal bed for ballads', defaultAttack: 44, defaultDecayRelease: 92, defaultAmpDyn: 1, defaultFilterDyn: 1 },

  // Brass
  { number: 58, category: 'Brass', name: 'Studio Brass Section', character: 'Punchy pop/soul horn section with crisp attack', defaultAttack: 6, defaultDecayRelease: 68, defaultAmpDyn: 1, defaultFilterDyn: 1 },
  { number: 59, category: 'Brass', name: 'French Horns Legato', character: 'Noble cinematic French horn ensemble', defaultAttack: 28, defaultDecayRelease: 82, defaultAmpDyn: 1, defaultFilterDyn: 1 },
  { number: 60, category: 'Brass', name: 'Analog Poly Brass', character: 'Fat 80s sawtooth synth brass for splits & hooks', defaultAttack: 10, defaultDecayRelease: 72, defaultAmpDyn: 1, defaultFilterDyn: 1 },

  // Woodwinds
  { number: 70, category: 'Woodwinds', name: 'Concert Flute', character: 'Pure orchestral flute with airy chiff', defaultAttack: 14, defaultDecayRelease: 70, defaultAmpDyn: 1, defaultFilterDyn: 0 },
  { number: 71, category: 'Woodwinds', name: 'Tenor Saxophone', character: 'Warm jazz tenor sax for upper-register split solos', defaultAttack: 12, defaultDecayRelease: 68, defaultAmpDyn: 1, defaultFilterDyn: 1 },

  // Synth Lead
  { number: 82, category: 'Synth Lead', name: 'Classic Mini Lead', character: 'Fat vintage analog lead voice for right-hand solos', defaultAttack: 4, defaultDecayRelease: 68, defaultAmpDyn: 1, defaultFilterDyn: 1 },
  { number: 83, category: 'Synth Lead', name: 'Sync Bright Lead', character: 'Cutting oscillator-sync lead', defaultAttack: 2, defaultDecayRelease: 66, defaultAmpDyn: 1, defaultFilterDyn: 1 },

  // Organ
  { number: 94, category: 'Organ', name: 'B3 Full Drawbars', character: 'Classic tonewheel organ — add Amp Twin/Dist + FX2 Chorus/Vibe', defaultAttack: 0, defaultDecayRelease: 64, defaultAmpDyn: 0, defaultFilterDyn: 0 },
  { number: 95, category: 'Organ', name: 'Organ Flute 8+4', character: 'Mellow gospel/jazz drawbar organ registration', defaultAttack: 0, defaultDecayRelease: 64, defaultAmpDyn: 0, defaultFilterDyn: 0 },
  { number: 96, category: 'Organ', name: 'Cathedral Pipe Organ', character: 'Majestic church pipe organ with wide spatial presence', defaultAttack: 18, defaultDecayRelease: 80, defaultAmpDyn: 0, defaultFilterDyn: 0 },

  // Plucked & Vintage
  { number: 110, category: 'Plucked', name: 'Acoustic Guitar Finger', character: 'Warm steel-string fingerstyle acoustic guitar', defaultAttack: 0, defaultDecayRelease: 54, defaultAmpDyn: 1, defaultFilterDyn: 1 },
  { number: 111, category: 'Plucked', name: 'Celesta Bell', character: 'Delicate orchestral celesta for sparkling piano doubling', defaultAttack: 0, defaultDecayRelease: 56, defaultAmpDyn: 1, defaultFilterDyn: 0 },

  // Bass (ideal for SYNT | PNO left-hand split!)
  { number: 130, category: 'Bass', name: 'Acoustic Upright Bass', character: 'Warm plucked jazz double bass — classic left-hand split partner', defaultAttack: 0, defaultDecayRelease: 48, defaultAmpDyn: 1, defaultFilterDyn: 1 },
  { number: 131, category: 'Bass', name: 'Fender Jazz Bass', character: 'Punchy electric finger bass for groove splits', defaultAttack: 0, defaultDecayRelease: 50, defaultAmpDyn: 1, defaultFilterDyn: 1 },
  { number: 132, category: 'Bass', name: 'Analog Sub Bass', character: 'Deep warm Moog-style synth bass for modern pop/R&B', defaultAttack: 2, defaultDecayRelease: 58, defaultAmpDyn: 1, defaultFilterDyn: 1 },
  { number: 158, category: 'Synth Pad', name: 'Piano80 Layer', character: 'Iconic Nord Grand Studio 80 shimmer layer (Manual p. 6)', defaultAttack: 20, defaultDecayRelease: 86, defaultAmpDyn: 1, defaultFilterDyn: 1 },
];

export function findSampleByNumber(num: number): SampleEntry | undefined {
  return SAMPLE_CATALOG.find((s) => s.number === num);
}
