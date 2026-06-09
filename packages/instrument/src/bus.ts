import type { PerfEvent } from '@perfhud/shared';

type Listener = (event: PerfEvent) => void;

const listeners: Listener[] = [];

export function emit(event: PerfEvent): void {
  for (const listener of listeners) {
    listener(event);
  }
}

export function subscribe(listener: Listener): () => void {
  listeners.push(listener);
  return () => {
    const idx = listeners.indexOf(listener);
    if (idx !== -1) listeners.splice(idx, 1);
  };
}
