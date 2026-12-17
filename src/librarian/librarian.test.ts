import { describe, expect, it } from 'vitest';
import { initSchema } from '../schema';
import {
  createPatchFile,
  parsePatchJson,
  serializePatchJson,
  serializePatchMidiFile,
} from './serializer';
import { PatchVault } from './vault';

describe('Patch Librarian serializer and Vault', () => {
  const reg = initSchema();

  it('round-trips .nordgrand.json patch files cleanly', () => {
    const patch = createPatchFile('Concert Royal + Pad', {
      'sel.pianoType': 0,
      'sel.pianoModel': 0,
      'reverb.dryWet': 46,
    }, { category: 'Layer', notes: 'Ballad intro' });

    const json = serializePatchJson(patch);
    const parsed = parsePatchJson(json);

    expect(parsed.name).toBe('Concert Royal + Pad');
    expect(parsed.category).toBe('Layer');
    expect(parsed.values['reverb.dryWet']).toBe(46);
  });

  it('exports valid Type-0 Standard MIDI File (.mid) with MThd and MTrk chunks', () => {
    const patch = createPatchFile('Rhodes Trem', { 'fx1.enable': 1, 'fx1.type': 1 });
    const bytes = serializePatchMidiFile(patch, reg, 1);

    // MThd header magic
    expect(String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3])).toBe('MThd');
    // MTrk header magic at offset 14
    expect(String.fromCharCode(bytes[14], bytes[15], bytes[16], bytes[17])).toBe('MTrk');
    // Ends with End-of-Track FF 2F 00
    expect(Array.from(bytes.slice(-3))).toEqual([0xff, 0x2f, 0x00]);
  });

  it('saves, lists, and deletes patches in PatchVault', async () => {
    const vault = new PatchVault();
    const p1 = createPatchFile('Patch One', { 'piano.level': 100 });
    await vault.save(p1);
    const list1 = await vault.list();
    expect(list1.some((p) => p.id === p1.id)).toBe(true);

    await vault.remove(p1.id);
    const list2 = await vault.list();
    expect(list2.some((p) => p.id === p1.id)).toBe(false);
  });
});
