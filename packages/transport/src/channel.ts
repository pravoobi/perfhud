import type { PerfEvent } from '@perfhud/shared';
import { RingBuffer } from './ring-buffer.js';

const CHANNEL_NAME = '__perfhud__';
const BUFFER_CAPACITY = 2000;

const buffer = new RingBuffer<PerfEvent>(BUFFER_CAPACITY);
let channel: BroadcastChannel | null = null;

// Batch events from one React commit into a single postMessage.
// Serialization cost is deferred to a microtask, keeping onCommitFiberRoot overhead minimal.
let pending: PerfEvent[] | null = null;

export function initPublisher(): void {
  channel = new BroadcastChannel(CHANNEL_NAME);
}

export function publish(event: PerfEvent): void {
  buffer.push(event);
  if (!pending) {
    pending = [event];
    queueMicrotask(() => {
      if (pending && channel) channel.postMessage(pending);
      pending = null;
    });
  } else {
    pending.push(event);
  }
}

export function getBuffer(): PerfEvent[] {
  return buffer.toArray();
}

export function subscribe(callback: (event: PerfEvent) => void): () => void {
  const ch = new BroadcastChannel(CHANNEL_NAME);
  const handler = (e: MessageEvent<PerfEvent | PerfEvent[]>) => {
    const data = e.data;
    if (Array.isArray(data)) {
      for (const ev of data) callback(ev);
    } else {
      callback(data);
    }
  };
  ch.addEventListener('message', handler);
  return () => {
    ch.removeEventListener('message', handler);
    ch.close();
  };
}
