export interface ParamChange {
  readonly id: string;
  readonly before: number;
  readonly after: number;
}

export interface HistoryEntry {
  readonly label: string;
  readonly changes: readonly ParamChange[];
}

const MAX_UNDO = 100;

export class HistoryStore {
  private undoStack = $state<HistoryEntry[]>([]);
  private redoStack = $state<HistoryEntry[]>([]);
  private activeGesture: { label: string; before: Map<string, number>; after: Map<string, number> } | null =
    null;

  activeSlot = $state<'A' | 'B'>('A');
  slotA = $state<Record<string, number>>({});
  slotB = $state<Record<string, number>>({});

  get canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  get canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  initCompare(initial: Record<string, number>): void {
    this.slotA = { ...initial };
    this.slotB = { ...initial };
    this.activeSlot = 'A';
  }

  copyToSlot(target: 'A' | 'B', snapshot: Record<string, number>): void {
    if (target === 'A') this.slotA = { ...snapshot };
    else this.slotB = { ...snapshot };
  }

  switchSlot(currentSnapshot: Record<string, number>): {
    nextSlot: 'A' | 'B';
    diff: Record<string, number>;
  } {
    if (this.activeSlot === 'A') {
      this.slotA = { ...currentSnapshot };
      this.activeSlot = 'B';
      return { nextSlot: 'B', diff: this.computeDiff(currentSnapshot, this.slotB) };
    }
    this.slotB = { ...currentSnapshot };
    this.activeSlot = 'A';
    return { nextSlot: 'A', diff: this.computeDiff(currentSnapshot, this.slotA) };
  }

  diffIdsAgainstOtherSlot(currentValues: Map<string, number>): Set<string> {
    const other = this.activeSlot === 'A' ? this.slotB : this.slotA;
    const diffs = new Set<string>();
    for (const [id, otherVal] of Object.entries(other)) {
      const curVal = currentValues.get(id);
      if (curVal !== undefined && curVal !== otherVal) {
        diffs.add(id);
      }
    }
    return diffs;
  }

  beginGesture(label: string): void {
    if (this.activeGesture) this.endGesture();
    this.activeGesture = { label, before: new Map(), after: new Map() };
  }

  recordChange(id: string, before: number, after: number, label = id): void {
    if (before === after) return;
    if (this.activeGesture) {
      if (!this.activeGesture.before.has(id)) {
        this.activeGesture.before.set(id, before);
      }
      this.activeGesture.after.set(id, after);
      return;
    }
    this.pushEntry({ label, changes: [{ id, before, after }] });
  }

  recordBatch(changes: readonly ParamChange[], label: string): void {
    const meaningful = changes.filter((c) => c.before !== c.after);
    if (meaningful.length === 0) return;
    this.pushEntry({ label, changes: meaningful });
  }

  endGesture(): void {
    if (!this.activeGesture) return;
    const changes: ParamChange[] = [];
    for (const [id, after] of this.activeGesture.after.entries()) {
      const before = this.activeGesture.before.get(id);
      if (before !== undefined && before !== after) {
        changes.push({ id, before, after });
      }
    }
    const label = this.activeGesture.label;
    this.activeGesture = null;
    if (changes.length > 0) {
      this.pushEntry({ label, changes });
    }
  }

  popUndo(): HistoryEntry | null {
    if (this.activeGesture) this.endGesture();
    const entry = this.undoStack.pop();
    if (!entry) return null;
    this.redoStack.push(entry);
    return entry;
  }

  popRedo(): HistoryEntry | null {
    const entry = this.redoStack.pop();
    if (!entry) return null;
    this.undoStack.push(entry);
    return entry;
  }

  clear(): void {
    this.undoStack = [];
    this.redoStack = [];
    this.activeGesture = null;
  }

  private pushEntry(entry: HistoryEntry): void {
    this.undoStack.push(entry);
    if (this.undoStack.length > MAX_UNDO) {
      this.undoStack.shift();
    }
    this.redoStack = [];
  }

  private computeDiff(
    from: Record<string, number>,
    to: Record<string, number>,
  ): Record<string, number> {
    const diff: Record<string, number> = {};
    for (const [id, val] of Object.entries(to)) {
      if (from[id] !== val) {
        diff[id] = val;
      }
    }
    return diff;
  }
}
