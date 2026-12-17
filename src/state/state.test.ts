import { describe, expect, it } from 'vitest';
import { encodeCC } from '../protocol/midi-codec';
import { initSchema } from '../schema';
import { HistoryStore } from './history.svelte';
import { PianoStore } from './piano.svelte';
import { SyncCoordinator } from './sync.svelte';

describe('State stores, bidirectional MIDI sync, Undo/Redo, A/B compare, and Randomizer', () => {
  const reg = initSchema();

  it('coalesces knob drag gestures into single Undo/Redo steps', () => {
    const store = new PianoStore(reg);
    const history = new HistoryStore();
    const sync = new SyncCoordinator(store, history);

    const start = store.getNumber('reverb.dryWet');
    sync.beginGesture('Reverb Mix');
    sync.setParam('reverb.dryWet', 50);
    sync.setParam('reverb.dryWet', 72);
    sync.setParam('reverb.dryWet', 90);
    sync.endGesture();

    expect(store.getNumber('reverb.dryWet')).toBe(90);
    expect(history.canUndo).toBe(true);

    sync.undo();
    expect(store.getNumber('reverb.dryWet')).toBe(start);
    expect(history.canRedo).toBe(true);

    sync.redo();
    expect(store.getNumber('reverb.dryWet')).toBe(90);
  });

  it('tracks A/B compare diffs and switches cleanly', () => {
    const store = new PianoStore(reg);
    const history = new HistoryStore();
    const sync = new SyncCoordinator(store, history);

    history.initCompare(store.snapshot());
    sync.setParam('eq.bass', 92);
    expect(history.diffIdsAgainstOtherSlot(store.values).has('eq.bass')).toBe(true);

    sync.toggleCompare(); // A -> B
    expect(history.activeSlot).toBe('B');
    expect(store.getNumber('eq.bass')).toBe(64);

    sync.toggleCompare(); // B -> A
    expect(history.activeSlot).toBe('A');
    expect(store.getNumber('eq.bass')).toBe(92);
  });

  it('updates PianoStore and lastIncomingCC when physical Nord Grand sends MIDI CC', () => {
    const store = new PianoStore(reg);
    const history = new HistoryStore();
    const sync = new SyncCoordinator(store, history);

    // Simulate turning Piano Level (CC 34) on physical Nord Grand to 95
    sync.virtualDevice.simulateIncoming(encodeCC(1, 34, 95));
    expect(store.getNumber('piano.level')).toBe(95);
    expect(sync.lastIncomingCC?.cc).toBe(34);
    expect(sync.lastIncomingCC?.value).toBe(95);
  });

  it('respects locked parameters during Musical Randomize', () => {
    const store = new PianoStore(reg);
    const history = new HistoryStore();
    const sync = new SyncCoordinator(store, history);

    sync.setParam('reverb.dryWet', 42);
    sync.toggleLock('reverb.dryWet');

    for (let i = 0; i < 10; i++) {
      sync.randomizeSections(['reverb', 'eq'], 'Randomize FX');
    }
    expect(store.getNumber('reverb.dryWet')).toBe(42);
  });
});
