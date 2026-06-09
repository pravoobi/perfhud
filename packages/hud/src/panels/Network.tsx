/** @jsxImportSource preact */
import { useState, useEffect } from 'preact/hooks';
import { subscribe } from '@perfhud/transport';
import type { NetworkEvent } from '@perfhud/shared';

const BAR_W = 180;

function statusColor(e: NetworkEvent): string {
  if (e.endTime === null) return '#555';
  if (e.blockedByLongTask) return '#ffa400';
  if (e.statusCode === null || e.statusCode >= 400) return '#ff4e42';
  return '#0cce6b';
}

function shortUrl(url: string): string {
  try {
    const u = new URL(url);
    const path = u.pathname + (u.search ? u.search.slice(0, 20) : '');
    return path.length > 36 ? '…' + path.slice(-35) : path;
  } catch {
    return url.length > 36 ? '…' + url.slice(-35) : url;
  }
}

function fmt(ms: number): string {
  return ms >= 1000 ? (ms / 1000).toFixed(2) + 's' : Math.round(ms) + 'ms';
}

export function NetworkPanel() {
  const [events, setEvents] = useState<NetworkEvent[]>([]);
  const [hovered, setHovered] = useState<NetworkEvent | null>(null);

  useEffect(() => {
    const unsub = subscribe((event) => {
      if (event.kind !== 'network') return;
      setEvents((prev) => {
        const idx = prev.findIndex((e) => e.id === event.id);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = event as NetworkEvent;
          return next;
        }
        return [...prev, event as NetworkEvent].slice(-60);
      });
    });
    return unsub;
  }, []);

  if (events.length === 0) {
    return <div style={{ color: '#555', padding: '8px 0' }}>No network requests captured yet. Make a fetch() or XHR call to see the waterfall.</div>;
  }

  const tMin = Math.min(...events.map((e) => e.startTime));
  const tMax = Math.max(...events.map((e) => e.endTime ?? e.startTime + 50));
  const range = Math.max(tMax - tMin, 50);

  return (
    <div style={{ fontSize: 11 }}>
      {/* header */}
      <div style={{ display: 'flex', gap: 4, padding: '2px 0', borderBottom: '1px solid #333', color: '#555', marginBottom: 2 }}>
        <span style={{ width: 32 }}>M</span>
        <span style={{ flex: 1 }}>URL</span>
        <span style={{ width: 36, textAlign: 'right' }}>status</span>
        <span style={{ width: BAR_W, textAlign: 'center' }}>waterfall</span>
        <span style={{ width: 48, textAlign: 'right' }}>dur</span>
      </div>

      {events.map((e) => {
        const xPct = ((e.startTime - tMin) / range) * BAR_W;
        const wPct = e.duration != null ? Math.max(2, (e.duration / range) * BAR_W) : 4;
        const color = statusColor(e);
        const inFlight = e.endTime === null;

        return (
          <div
            key={e.id}
            onMouseEnter={() => setHovered(e)}
            onMouseLeave={() => setHovered(null)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              padding: '2px 0',
              borderBottom: '1px solid #1a1a2e',
              background: hovered?.id === e.id ? '#1e2a3a' : 'transparent',
            }}
          >
            <span style={{ width: 32, color: '#888' }}>{e.method.slice(0, 4)}</span>
            <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#c0d0e0' }}>
              {shortUrl(e.url)}
            </span>
            <span style={{ width: 36, textAlign: 'right', color }}>
              {e.statusCode ?? (inFlight ? '…' : '—')}
            </span>
            <svg width={BAR_W} height={12} style={{ flexShrink: 0 }}>
              {/* time axis background */}
              <rect x={0} y={4} width={BAR_W} height={4} fill="#222" rx="1" />
              {/* request bar */}
              <rect
                x={xPct}
                y={inFlight ? 2 : 3}
                width={wPct}
                height={inFlight ? 8 : 6}
                fill={color}
                rx="1"
                opacity={inFlight ? 0.6 : 1}
              />
              {/* blocked overlay */}
              {e.blockedByLongTask && (
                <rect x={xPct} y={3} width={wPct} height={6} fill="#ffa400" rx="1" opacity={0.35} />
              )}
            </svg>
            <span style={{ width: 48, textAlign: 'right', color: '#888' }}>
              {e.duration != null ? fmt(e.duration) : '…'}
            </span>
          </div>
        );
      })}

      {/* tooltip */}
      {hovered && (
        <div style={{ marginTop: 4, padding: '4px 6px', background: '#0d1117', borderRadius: 4, fontSize: 10, color: '#888', wordBreak: 'break-all' }}>
          <span style={{ color: '#e0e0e0' }}>{hovered.method} </span>
          <span>{hovered.url}</span>
          {hovered.blockedByLongTask && <span style={{ color: '#ffa400' }}> · blocked by long task</span>}
        </div>
      )}
    </div>
  );
}
