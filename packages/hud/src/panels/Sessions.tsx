/** @jsxImportSource preact */
import { useState, useEffect } from 'preact/hooks';
import { listSessions, deleteSession } from '@perfhud/storage';
import { diffSessions, formatDiff } from '@perfhud/storage';
import type { Session } from '@perfhud/shared';

function exportSession(session: Session): void {
  const blob = new Blob([JSON.stringify(session, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `perfhud-${session.id.slice(0, 8)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function fmtDate(ts: number): string {
  return new Date(ts).toLocaleTimeString();
}

function eventSummary(s: Session): string {
  const components = s.events.filter((e) => e.kind === 'component-commit').length;
  const network = s.events.filter((e) => e.kind === 'network').length;
  return `${components} renders · ${network} requests`;
}

export function SessionsPanel({ currentSessionId }: { currentSessionId: string }) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [selA, setSelA] = useState<string | null>(null);
  const [selB, setSelB] = useState<string | null>(null);
  const [diffText, setDiffText] = useState<string | null>(null);

  const reload = () => listSessions().then(setSessions).catch(() => {});

  useEffect(() => {
    reload();
    const t = setInterval(reload, 4_000);
    return () => clearInterval(t);
  }, []);

  const runDiff = () => {
    const a = sessions.find((s) => s.id === selA);
    const b = sessions.find((s) => s.id === selB);
    if (a && b) setDiffText(formatDiff(diffSessions(a, b)));
  };

  const remove = (id: string) =>
    deleteSession(id)
      .then(reload)
      .catch(() => {});

  if (sessions.length === 0) {
    return (
      <div style={{ color: '#555', fontSize: 11 }}>
        No sessions saved yet. Sessions auto-save every 5 seconds. Interact with the page to generate data.
      </div>
    );
  }

  return (
    <div style={{ fontSize: 11 }}>
      {!diffText ? (
        <>
          <div style={{ color: '#888', marginBottom: 6 }}>
            Select two sessions and click Diff to compare. Current session: <span style={{ color: '#4a8a4a' }}>{currentSessionId.slice(0, 8)}…</span>
          </div>
          <div style={{ marginBottom: 8 }}>
            {sessions
              .slice()
              .reverse()
              .map((s) => {
                const isCurrent = s.id === currentSessionId;
                const isSelA = s.id === selA;
                const isSelB = s.id === selB;
                const highlight = isSelA ? '#2a4a2a' : isSelB ? '#2a2a4a' : isCurrent ? '#1e2a3a' : 'transparent';

                return (
                  <div
                    key={s.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '3px 4px',
                      borderRadius: 3,
                      background: highlight,
                      marginBottom: 2,
                    }}
                  >
                    <span style={{ color: '#888', minWidth: 60 }}>{fmtDate(s.startedAt)}</span>
                    <span style={{ color: '#aaa', minWidth: 80 }}>{s.route}</span>
                    <span style={{ color: '#666', flex: 1 }}>{eventSummary(s)}</span>
                    {isCurrent && <span style={{ color: '#4a8a4a', fontSize: 10 }}>live</span>}
                    <button
                      onClick={() => setSelA(s.id)}
                      style={{ background: isSelA ? '#2a6a2a' : '#222', color: '#aaa', border: 'none', borderRadius: 3, padding: '1px 5px', cursor: 'pointer', fontSize: 10 }}
                    >
                      A
                    </button>
                    <button
                      onClick={() => setSelB(s.id)}
                      style={{ background: isSelB ? '#2a2a6a' : '#222', color: '#aaa', border: 'none', borderRadius: 3, padding: '1px 5px', cursor: 'pointer', fontSize: 10 }}
                    >
                      B
                    </button>
                    <button
                      onClick={() => exportSession(s)}
                      style={{ background: 'transparent', color: '#4a8a8a', border: 'none', cursor: 'pointer', fontSize: 10 }}
                      title="Download as JSON for use with: perfhud diff a.json b.json"
                    >
                      ↓
                    </button>
                    {!isCurrent && (
                      <button
                        onClick={() => remove(s.id)}
                        style={{ background: 'transparent', color: '#555', border: 'none', cursor: 'pointer', fontSize: 12, lineHeight: 1 }}
                      >
                        ×
                      </button>
                    )}
                  </div>
                );
              })}
          </div>
          <button
            onClick={runDiff}
            disabled={!selA || !selB || selA === selB}
            style={{
              background: selA && selB && selA !== selB ? '#4a4a8a' : '#222',
              color: selA && selB && selA !== selB ? '#e0e0e0' : '#555',
              border: 'none',
              borderRadius: 4,
              padding: '3px 12px',
              cursor: selA && selB && selA !== selB ? 'pointer' : 'default',
              fontSize: 11,
            }}
          >
            Diff A → B
          </button>
        </>
      ) : (
        <div>
          <button
            onClick={() => setDiffText(null)}
            style={{ background: 'transparent', color: '#888', border: 'none', cursor: 'pointer', marginBottom: 6, fontSize: 11 }}
          >
            ← Back
          </button>
          <pre style={{ margin: 0, fontSize: 10, color: '#aaa', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
            {diffText}
          </pre>
        </div>
      )}
    </div>
  );
}
