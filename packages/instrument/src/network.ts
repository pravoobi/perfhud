import { emit } from './bus.js';
import type { NetworkEvent } from '@perfhud/shared';

let idCounter = 0;

function isBlockedByLongTask(startTime: number, endTime: number): boolean {
  const entries = performance.getEntriesByType('longtask') as PerformanceEntry[];
  return entries.some((entry) => {
    const taskEnd = entry.startTime + entry.duration;
    return entry.startTime < endTime && taskEnd > startTime;
  });
}

export function initNetwork(): void {
  instrumentFetch();
  instrumentXHR();
}

function instrumentFetch(): void {
  const originalFetch = globalThis.fetch.bind(globalThis);

  globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const method = init?.method?.toUpperCase() ?? 'GET';
    const startTime = performance.now();
    const id = `net-${++idCounter}`;

    const partial: Omit<NetworkEvent, 'endTime' | 'duration' | 'statusCode' | 'blockedByLongTask'> = {
      id,
      kind: 'network',
      timestamp: Date.now(),
      url,
      method,
      startTime,
      initiator: 'fetch',
    };

    try {
      const response = await originalFetch(input, init);
      const endTime = performance.now();
      const duration = endTime - startTime;

      emit({
        ...partial,
        endTime,
        duration,
        statusCode: response.status,
        blockedByLongTask: isBlockedByLongTask(startTime, endTime),
      });

      return response;
    } catch (err) {
      const endTime = performance.now();
      emit({
        ...partial,
        endTime,
        duration: endTime - startTime,
        statusCode: null,
        blockedByLongTask: isBlockedByLongTask(startTime, endTime),
      });
      throw err;
    }
  };
}

function instrumentXHR(): void {
  const OriginalXHR = globalThis.XMLHttpRequest;

  class InstrumentedXHR extends OriginalXHR {
    private _perfUrl = '';
    private _perfMethod = 'GET';
    private _perfStart = 0;
    private _perfId = '';

    override open(method: string, url: string | URL, ...args: [boolean?, string?, string?]): void {
      this._perfUrl = typeof url === 'string' ? url : url.href;
      this._perfMethod = method.toUpperCase();
      this._perfId = `net-${++idCounter}`;
      // @ts-expect-error — overload spread
      super.open(method, url, ...args);
    }

    override send(body?: Document | XMLHttpRequestBodyInit | null): void {
      this._perfStart = performance.now();

      this.addEventListener('loadend', () => {
        const endTime = performance.now();
        const duration = endTime - this._perfStart;
        emit({
          id: this._perfId,
          kind: 'network',
          timestamp: Date.now(),
          url: this._perfUrl,
          method: this._perfMethod,
          startTime: this._perfStart,
          endTime,
          duration,
          statusCode: this.status || null,
          blockedByLongTask: isBlockedByLongTask(this._perfStart, endTime),
          initiator: 'xhr',
        });
      });

      super.send(body);
    }
  }

  globalThis.XMLHttpRequest = InstrumentedXHR;
}
