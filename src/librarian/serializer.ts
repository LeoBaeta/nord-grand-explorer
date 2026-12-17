import {
  encodeBankProgram,
  encodeCC,
  encodeSteppedCC,
  NORD_BANK_MSB,
  sampleNumberToMidi,
} from '../protocol/midi-codec';
import type { ParamRegistry } from '../schema';

export interface NordGrandPatchFile {
  readonly format: 'nord-grand-explorer';
  readonly version: 1;
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly notes: string;
  readonly createdAt: string;
  readonly values: Record<string, number>;
}

export function createPatchFile(
  name: string,
  values: Record<string, number>,
  options: { id?: string; category?: string; notes?: string } = {},
): NordGrandPatchFile {
  return {
    format: 'nord-grand-explorer',
    version: 1,
    id:
      options.id ??
      `ng-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    name: name.trim() || 'Untitled Nord Patch',
    category: options.category?.trim() || 'Custom',
    notes: options.notes?.trim() || '',
    createdAt: new Date().toISOString(),
    values: { ...values },
  };
}

export function serializePatchJson(patch: NordGrandPatchFile): string {
  return JSON.stringify(patch, null, 2);
}

export function parsePatchJson(raw: string): NordGrandPatchFile {
  const parsed = JSON.parse(raw) as Partial<NordGrandPatchFile>;
  if (parsed.format !== 'nord-grand-explorer' || parsed.version !== 1 || !parsed.values) {
    throw new Error('Invalid .nordgrand.json file format.');
  }
  const cleanValues: Record<string, number> = {};
  for (const [k, v] of Object.entries(parsed.values)) {
    if (typeof v === 'number' && Number.isFinite(v)) {
      cleanValues[k] = Math.round(v);
    }
  }
  return createPatchFile(parsed.name ?? 'Imported Patch', cleanValues, {
    id: parsed.id,
    category: parsed.category,
    notes: parsed.notes,
  });
}

/**
 * Export a Nord Grand patch snapshot as a standard Type-0 MIDI File (.mid)
 * containing Piano & Sample Bank Select + PC followed by all panel CCs.
 * Drop directly onto any DAW track to recall the entire Nord Grand state!
 */
export function serializePatchMidiFile(
  patch: NordGrandPatchFile,
  registry: ParamRegistry,
  channel = 1,
): Uint8Array {
  const events: Array<{ delta: number; bytes: Uint8Array }> = [];

  // Track Name meta event (FF 03 len text)
  const titleBytes = new TextEncoder().encode(patch.name.slice(0, 64));
  const metaTitle = new Uint8Array(3 + titleBytes.length);
  metaTitle[0] = 0xff;
  metaTitle[1] = 0x03;
  metaTitle[2] = titleBytes.length;
  metaTitle.set(titleBytes, 3);
  events.push({ delta: 0, bytes: metaTitle });

  // Piano Type/Model selection
  const pianoType = patch.values['sel.pianoType'] ?? 0;
  const pianoModel = patch.values['sel.pianoModel'] ?? 0;
  for (const frame of encodeBankProgram(channel, NORD_BANK_MSB.PIANO, pianoType, pianoModel)) {
    events.push({ delta: 4, bytes: frame });
  }

  // Sample selection
  const sampleNum = patch.values['sel.sampleNumber'] ?? 1;
  const smp = sampleNumberToMidi(sampleNum);
  for (const frame of encodeBankProgram(channel, smp.msb, smp.lsb, smp.pc)) {
    events.push({ delta: 4, bytes: frame });
  }

  // All panel CCs (excluding transient pedals)
  for (const def of registry.allWithCC()) {
    if (def.section === 'pedals') continue;
    const rawVal = patch.values[def.id] ?? def.defaultValue;
    const ccVal = def.steppedCC
      ? encodeSteppedCC(rawVal - def.min, def.max - def.min + 1)
      : rawVal;
    events.push({ delta: 2, bytes: encodeCC(channel, def.cc!, ccVal) });
  }

  // End of Track meta event (FF 2F 00)
  events.push({ delta: 0, bytes: new Uint8Array([0xff, 0x2f, 0x00]) });

  const trackChunks: number[] = [];
  for (const ev of events) {
    trackChunks.push(...encodeVarLen(ev.delta));
    for (const b of ev.bytes) trackChunks.push(b);
  }

  // MThd header (14 bytes): format 0, 1 track, 480 TPQN
  const header = [
    0x4d, 0x54, 0x68, 0x64,
    0x00, 0x00, 0x00, 0x06,
    0x00, 0x00,
    0x00, 0x01,
    0x01, 0xe0,
  ];
  const len = trackChunks.length;
  const trackHeader = [
    0x4d, 0x54, 0x72, 0x6b,
    (len >>> 24) & 0xff,
    (len >>> 16) & 0xff,
    (len >>> 8) & 0xff,
    len & 0xff,
  ];

  return new Uint8Array([...header, ...trackHeader, ...trackChunks]);
}

function encodeVarLen(value: number): number[] {
  let v = Math.max(0, Math.floor(value));
  const out = [v & 0x7f];
  v >>>= 7;
  while (v > 0) {
    out.unshift((v & 0x7f) | 0x80);
    v >>>= 7;
  }
  return out;
}
