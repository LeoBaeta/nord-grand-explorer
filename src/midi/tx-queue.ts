/**
 * Paced, CC-coalescing MIDI transmit queue.
 *
 * - Continuous CC edits to the same (channel, cc) overwrite any queued frame
 *   for that same controller, preventing USB MIDI floods during fast knob drags.
 * - Ordered messages (Bank Select MSB → LSB → Program Change, Note On/Off, Panic)
 *   are sent in strict FIFO order without coalescing.
 */

export interface TxQueueItem {
  readonly bytes: Uint8Array;
  readonly coalesceKey?: string;
  readonly summary: string;
}

export type TxSender = (bytes: Uint8Array, summary: string) => void;

export class TxQueue {
  private readonly queue: TxQueueItem[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly intervalMs: number;
  private readonly sender: TxSender;

  constructor(sender: TxSender, intervalMs = 8) {
    this.sender = sender;
    this.intervalMs = intervalMs;
  }

  enqueue(item: TxQueueItem): void {
    if (item.coalesceKey) {
      const idx = this.queue.findIndex((q) => q.coalesceKey === item.coalesceKey);
      if (idx >= 0) {
        this.queue[idx] = item;
        this.schedule();
        return;
      }
    }
    this.queue.push(item);
    this.schedule();
  }

  enqueueImmediate(bytes: Uint8Array, summary: string): void {
    this.sender(bytes, summary);
  }

  clear(): void {
    this.queue.length = 0;
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  get pending(): number {
    return this.queue.length;
  }

  private schedule(): void {
    if (this.timer !== null) return;
    this.pump();
  }

  private pump(): void {
    const next = this.queue.shift();
    if (!next) {
      this.timer = null;
      return;
    }
    this.sender(next.bytes, next.summary);
    this.timer = setTimeout(() => {
      this.timer = null;
      if (this.queue.length > 0) {
        this.pump();
      }
    }, this.intervalMs);
  }
}
