import { SvelteMap } from 'svelte/reactivity';
import type { ViewId } from '../schema';

const VALID_VIEWS: readonly ViewId[] = [
  'program',
  'piano',
  'synth',
  'effects',
  'librarian',
  'system',
];

function initialViewFromUrl(): { view: ViewId; deep: boolean } {
  if (typeof window === 'undefined') return { view: 'program', deep: false };
  const params = new URLSearchParams(window.location.search);
  const v = params.get('view') as ViewId | null;
  const view = v && VALID_VIEWS.includes(v) ? v : 'program';
  const deep = params.get('deep') === '1';
  return { view, deep };
}

export class UiStore {
  activeView = $state<ViewId>('program');
  commandPaletteOpen = $state(false);
  midiDrawerOpen = $state(false);
  highlightedParamId = $state<string | null>(null);
  readonly deepDiveOpen = new SvelteMap<ViewId, boolean>();
  private highlightTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    const init = initialViewFromUrl();
    this.activeView = init.view;
    if (init.deep) {
      this.deepDiveOpen.set(init.view, true);
    }
  }

  navigate(view: ViewId): void {
    this.activeView = view;
  }

  isDeepDiveOpen(view: ViewId): boolean {
    return this.deepDiveOpen.get(view) ?? false;
  }

  toggleDeepDive(view: ViewId): void {
    this.deepDiveOpen.set(view, !this.isDeepDiveOpen(view));
  }

  jumpToParam(view: ViewId, paramId: string, layer: 1 | 2): void {
    this.activeView = view;
    if (layer === 2) {
      this.deepDiveOpen.set(view, true);
    }
    this.highlightedParamId = paramId;
    if (this.highlightTimer) clearTimeout(this.highlightTimer);
    this.highlightTimer = setTimeout(() => {
      this.highlightedParamId = null;
      this.highlightTimer = null;
    }, 2600);
  }
}
