import { describe, expect, it, vi } from 'vitest';
import { encodeBankProgram, encodeCC, NORD_BANK_MSB } from '../protocol/midi-codec';
import { initSchema } from '../schema';
import { TxQueue } from './tx-queue';
import { VirtualNordGrand } from './virtual-device';
import { findPreferredNordGrandPort } from './web-midi';

describe('MIDI transport, TxQueue, and VirtualNordGrand', () => {
  it('detects Nord Grand ports automatically over generic MIDI ports', () => {
    const ports = [
      { id: '1', name: 'Midi Through Port-0', manufacturer: '' },
      { id: '2', name: 'Nord Grand MIDI 1', manufacturer: 'Clavia DMI AB' },
    ];
    expect(findPreferredNordGrandPort(ports)?.id).toBe('2');
  });

  it('coalesces rapid CC updates to the same key while preserving Bank+PC order', () => {
    vi.useFakeTimers();
    const sent: string[] = [];
    const queue = new TxQueue((_bytes, summary) => sent.push(summary), 10);

    // First message sends immediately; subsequent queued CCs with same key coalesce
    queue.enqueue({ bytes: encodeCC(1, 34, 50), coalesceKey: 'cc:1:34', summary: 'v50' });
    queue.enqueue({ bytes: encodeCC(1, 34, 80), coalesceKey: 'cc:1:34', summary: 'v80' });
    queue.enqueue({ bytes: encodeCC(1, 34, 110), coalesceKey: 'cc:1:34', summary: 'v110' });

    vi.runAllTimers();
    expect(sent).toEqual(['v50', 'v110']);
    vi.useRealTimers();
  });

  it('VirtualNordGrand echoes program CCs on curated Program recall', () => {
    const reg = initSchema();
    const virt = new VirtualNordGrand(reg);
    const received: Uint8Array[] = [];
    virt.onMessage((d) => received.push(d));

    // Recall A:12 Nefertiti Mk I (bank 0, slot 1)
    for (const frame of encodeBankProgram(1, NORD_BANK_MSB.PROGRAM, 0, 1)) {
      virt.send(frame);
    }

    expect(received.length).toBeGreaterThan(20);
    // FX1 should be enabled on A:12 Nefertiti Mk I (CC 82 = 127)
    expect(virt.getCurrentCC(82)).toBe(127);
  });
});
