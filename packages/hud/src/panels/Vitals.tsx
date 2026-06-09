/** @jsxImportSource preact */
import { useState, useEffect } from 'preact/hooks';
import { subscribe } from '@perfhud/transport';
import type { WebVitalEvent } from '@perfhud/shared';
import { THRESHOLDS } from '@perfhud/shared';

const RATING_COLOR = {
  good: '#0cce6b',
  'needs-improvement': '#ffa400',
  poor: '#ff4e42',
} as const;

export function VitalsPanel() {
  const [vitals, setVitals] = useState<Map<string, WebVitalEvent>>(new Map());

  useEffect(() => {
    const unsub = subscribe((event) => {
      if (event.kind !== 'web-vital') return;
      setVitals((prev) => new Map(prev).set(event.name, event as WebVitalEvent));
    });
    return unsub;
  }, []);

  const names = ['LCP', 'INP', 'CLS', 'FCP', 'TTFB'] as const;

  return (
    <div>
      <div style={{ marginBottom: 8, color: '#888', fontSize: 11 }}>Core Web Vitals</div>
      {names.map((name) => {
        const vital = vitals.get(name);
        const threshold = THRESHOLDS[name];
        const value = vital?.value ?? null;
        const rating = vital?.rating ?? null;
        const pct = value !== null ? Math.min(100, (value / threshold.poor) * 100) : 0;

        return (
          <div key={name} style={{ marginBottom: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
              <span style={{ fontWeight: 'bold' }}>{name}</span>
              <span style={{ color: rating ? RATING_COLOR[rating] : '#555' }}>
                {value !== null ? (name === 'CLS' ? value.toFixed(3) : `${Math.round(value)}ms`) : '—'}
              </span>
            </div>
            <div style={{ background: '#333', borderRadius: 3, height: 6, overflow: 'hidden' }}>
              <div
                style={{
                  width: `${pct}%`,
                  height: '100%',
                  background: rating ? RATING_COLOR[rating] : '#555',
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
