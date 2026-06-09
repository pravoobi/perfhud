import { onLCP, onINP, onCLS, onTTFB, onFCP } from 'web-vitals';
import type { Metric } from 'web-vitals';
import { getRating } from '@perfhud/shared';
import type { VitalName, WebVitalEvent } from '@perfhud/shared';
import { emit } from './bus.js';

function toVitalEvent(metric: Metric): WebVitalEvent {
  return {
    id: metric.id,
    kind: 'web-vital',
    timestamp: Date.now(),
    name: metric.name as VitalName,
    value: metric.value,
    rating: getRating(metric.name as VitalName, metric.value),
    navigationType: metric.navigationType,
  };
}

export function initVitals(): void {
  onLCP((m) => emit(toVitalEvent(m)));
  onINP((m) => emit(toVitalEvent(m)));
  onCLS((m) => emit(toVitalEvent(m)));
  onTTFB((m) => emit(toVitalEvent(m)));
  onFCP((m) => emit(toVitalEvent(m)));
}
