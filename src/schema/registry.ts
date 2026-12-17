import type { ParamDef, ParamSection, ViewId } from './types';

export class ParamRegistry {
  private readonly byId = new Map<string, ParamDef>();
  private readonly byCC = new Map<number, ParamDef>();
  private readonly ordered: ParamDef[] = [];

  registerAll(defs: readonly ParamDef[]): void {
    for (const def of defs) {
      if (this.byId.has(def.id)) {
        throw new Error(`Duplicate parameter id: ${def.id}`);
      }
      this.byId.set(def.id, def);
      this.ordered.push(def);
      if (def.cc !== undefined) {
        if (this.byCC.has(def.cc)) {
          throw new Error(`Duplicate MIDI CC #${def.cc} on ${def.id}`);
        }
        this.byCC.set(def.cc, def);
      }
    }
  }

  get(id: string): ParamDef | undefined {
    return this.byId.get(id);
  }

  require(id: string): ParamDef {
    const def = this.byId.get(id);
    if (!def) throw new Error(`Unknown parameter: ${id}`);
    return def;
  }

  getByCC(cc: number): ParamDef | undefined {
    return this.byCC.get(cc);
  }

  all(): readonly ParamDef[] {
    return this.ordered;
  }

  allWithCC(): readonly ParamDef[] {
    return this.ordered.filter((p) => p.cc !== undefined);
  }

  byView(view: ViewId): readonly ParamDef[] {
    return this.ordered.filter((p) => p.view === view);
  }

  bySection(section: ParamSection): readonly ParamDef[] {
    return this.ordered.filter((p) => p.section === section);
  }

  formatValue(def: ParamDef, value: number): string {
    if (def.format) return def.format(value);
    if (def.enumLabels && value >= 0 && value < def.enumLabels.length) {
      return def.enumLabels[value];
    }
    return String(value);
  }

  search(query: string, limit = 30): readonly ParamDef[] {
    const q = query.trim().toLowerCase();
    if (!q) return this.ordered.slice(0, limit);
    const terms = q.split(/\s+/).filter(Boolean);
    const scored: Array<{ def: ParamDef; score: number }> = [];

    for (const def of this.ordered) {
      const hay = `${def.label} ${def.shortLabel ?? ''} ${def.id} ${def.section} ${def.cc !== undefined ? `cc${def.cc} cc ${def.cc}` : ''} ${def.description ?? ''}`.toLowerCase();
      if (!terms.every((t) => hay.includes(t))) continue;

      let score = 0;
      if (def.label.toLowerCase().startsWith(q)) score += 100;
      else if (def.label.toLowerCase().includes(q)) score += 50;
      if (def.cc !== undefined && (`cc${def.cc}` === q || String(def.cc) === q)) score += 90;
      if (def.layer === 1) score += 10;
      scored.push({ def, score });
    }

    scored.sort((a, b) => b.score - a.score || a.def.label.localeCompare(b.def.label));
    return scored.slice(0, limit).map((s) => s.def);
  }
}
