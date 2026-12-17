<script lang="ts">
  import CommandPalette from './components/shell/CommandPalette.svelte';
  import PartRail from './components/shell/PartRail.svelte';
  import StatusStrip from './components/shell/StatusStrip.svelte';
  import TopBar from './components/shell/TopBar.svelte';
  import EffectsView from './components/views/EffectsView.svelte';
  import LibrarianView from './components/views/LibrarianView.svelte';
  import PianoView from './components/views/PianoView.svelte';
  import ProgramView from './components/views/ProgramView.svelte';
  import SynthView from './components/views/SynthView.svelte';
  import SystemView from './components/views/SystemView.svelte';
  import { syncCoordinator, uiStore } from './state/app.svelte';

  function onGlobalKeyDown(e: KeyboardEvent) {
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      uiStore.commandPaletteOpen = !uiStore.commandPaletteOpen;
    } else if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
      if (document.activeElement?.tagName === 'INPUT') return;
      e.preventDefault();
      syncCoordinator.undo();
    } else if (mod && ((e.key.toLowerCase() === 'z' && e.shiftKey) || e.key.toLowerCase() === 'y')) {
      if (document.activeElement?.tagName === 'INPUT') return;
      e.preventDefault();
      syncCoordinator.redo();
    }
  }
</script>

<svelte:window onkeydown={onGlobalKeyDown} />

<div class="app-shell">
  <TopBar />

  <div class="workspace">
    <PartRail />

    <main class="main-canvas">
      {#if uiStore.activeView === 'program'}
        <ProgramView />
      {:else if uiStore.activeView === 'piano'}
        <PianoView />
      {:else if uiStore.activeView === 'synth'}
        <SynthView />
      {:else if uiStore.activeView === 'effects'}
        <EffectsView />
      {:else if uiStore.activeView === 'librarian'}
        <LibrarianView />
      {:else}
        <SystemView />
      {/if}
    </main>
  </div>

  <StatusStrip />
  <CommandPalette />
</div>

<style>
  .app-shell {
    display: flex;
    flex-direction: column;
    height: 100vh;
    width: 100%;
    max-width: var(--app-max-w);
    margin: 0 auto;
    background: var(--bg-canvas);
    border-left: 1px solid var(--border-subtle);
    border-right: 1px solid var(--border-subtle);
    box-shadow: 0 0 48px rgba(0, 0, 0, 0.55);
    overflow: hidden;
  }

  .workspace {
    flex: 1;
    display: flex;
    min-height: 0;
    overflow: hidden;
  }

  .main-canvas {
    flex: 1;
    overflow-y: auto;
    padding: 18px 20px 28px;
    min-width: 0;
  }
</style>
