import type { ParamDef, ParamRegistry, ParamSection } from '../schema';

/**
 * Musical Randomizer with lock-pin support.
 * Gently explores musical ranges (e.g. keeps reverb/delay dry-wet tasteful and EQ within ±8 dB)
 * while respecting any right-click locked parameters.
 */
export function generateMusicalRandom(
  registry: ParamRegistry,
  sections: readonly ParamSection[],
  lockedIds: ReadonlySet<string>,
  rng: () => number = Math.random,
): Record<string, number> {
  const out: Record<string, number> = {};
  const sectionSet = new Set(sections);

  for (const def of registry.all()) {
    if (!sectionSet.has(def.section)) continue;
    if (!def.randomizable) continue;
    if (lockedIds.has(def.id)) continue;

    out[def.id] = pickMusicalValue(def, rng);
  }
  return out;
}

function pickMusicalValue(def: ParamDef, rng: () => number): number {
  if (def.id === 'eq.bass' || def.id === 'eq.mid' || def.id === 'eq.treble') {
    // Stay within a musical ±7 dB window (roughly 34..94)
    return Math.round(34 + rng() * 60);
  }
  if (def.id === 'reverb.dryWet' || def.id === 'delay.dryWet') {
    return Math.round(18 + rng() * 58);
  }
  if (def.id === 'amp.drive') {
    return Math.round(16 + rng() * 56);
  }
  if (def.id === 'piano.timbre') {
    return Math.floor(rng() * 4);
  }
  if (def.kind === 'bool') {
    return rng() > 0.45 ? 1 : 0;
  }
  return Math.round(def.min + rng() * (def.max - def.min));
}
