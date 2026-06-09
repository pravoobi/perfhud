export type EventKind = 'component-commit' | 'web-vital' | 'network';

export interface BaseEvent {
  id: string;
  kind: EventKind;
  timestamp: number;
}

export interface PropChange {
  name: string;
  prev: unknown;
  next: unknown;
  referentiallyEqual: boolean;
}

export interface ComponentCommit extends BaseEvent {
  kind: 'component-commit';
  componentName: string;
  selfTime: number;
  totalTime: number;
  wasted: boolean;
  propChanges: PropChange[];
  producedDomChange: boolean;
}

export type VitalName = 'LCP' | 'INP' | 'CLS' | 'TTFB' | 'FCP';

export interface WebVitalEvent extends BaseEvent {
  kind: 'web-vital';
  name: VitalName;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  navigationType: string;
}

export interface NetworkEvent extends BaseEvent {
  kind: 'network';
  url: string;
  method: string;
  statusCode: number | null;
  startTime: number;
  endTime: number | null;
  duration: number | null;
  blockedByLongTask: boolean;
  initiator: 'fetch' | 'xhr';
}

export type PerfEvent = ComponentCommit | WebVitalEvent | NetworkEvent;

export interface Session {
  id: string;
  route: string;
  startedAt: number;
  endedAt: number | null;
  events: PerfEvent[];
}
