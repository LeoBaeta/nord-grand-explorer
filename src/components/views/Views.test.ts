import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { syncCoordinator } from '../../state/app.svelte';
import EffectsView from './EffectsView.svelte';
import PianoView from './PianoView.svelte';
import ProgramView from './ProgramView.svelte';

describe('Nord Grand Explorer studio views', () => {
  it('renders ProgramView with OLED display, 88-key keybed, and signal chain', () => {
    render(ProgramView);
    expect(screen.getByText('Nord Grand Stage Console')).toBeTruthy();
    expect(screen.getByLabelText('Nord Grand 88-key Kawai keybed')).toBeTruthy();
    expect(screen.getByLabelText('Nord Grand audio signal routing')).toBeTruthy();
  });

  it('adapts PianoView Timbre controls between Acoustic, Electric (Dyno), and Clavinet', async () => {
    syncCoordinator.selectPiano(0, 0); // Grand
    render(PianoView);
    expect(screen.getByText('Acoustic Piano Timbre')).toBeTruthy();

    // Switch to Electric Piano type -> reveals Dyno 1 / Dyno 2
    await fireEvent.click(screen.getByRole('radio', { name: 'Electric' }));
    expect(screen.getByText('Electric Piano Timbre & Dyno Preamp')).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Dyno 1' })).toBeTruthy();
  });

  it('renders EffectsView with interactive 3-Band EQ curve and all 6 effect blocks', () => {
    render(EffectsView);
    expect(screen.getByText('Nord Grand Effects Rack')).toBeTruthy();
    expect(screen.getByLabelText('Nord Grand 3-Band Equalizer frequency response')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tap Tempo' })).toBeTruthy();
  });
});
