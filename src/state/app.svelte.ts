import { initSchema, registry } from '../schema';
import { HistoryStore } from './history.svelte';
import { PianoStore } from './piano.svelte';
import { SyncCoordinator } from './sync.svelte';
import { UiStore } from './ui.svelte';

initSchema();

export const pianoStore = new PianoStore(registry);
export const historyStore = new HistoryStore();
export const syncCoordinator = new SyncCoordinator(pianoStore, historyStore);
export const uiStore = new UiStore();

// Boot into flagship A:11 Royal Grand 3D and initialize A/B compare baseline
syncCoordinator.selectProgram(0, 0);
historyStore.initCompare(pianoStore.snapshot());
