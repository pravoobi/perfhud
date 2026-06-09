/** @jsxImportSource preact */
import { useState, useEffect } from 'preact/hooks';
import { subscribe } from '@perfhud/transport';
import type { ComponentCommit } from '@perfhud/shared';

export function ComponentsPanel() {
  const [commits, setCommits] = useState<ComponentCommit[]>([]);
  const [selected, setSelected] = useState<ComponentCommit | null>(null);

  useEffect(() => {
    const unsub = subscribe((event) => {
      if (event.kind !== 'component-commit') return;
      setCommits((prev) => [event as ComponentCommit, ...prev].slice(0, 100));
    });
    return unsub;
  }, []);

  return (
    <div style={{ display: 'flex', height: '100%', gap: 8 }}>
      <div style={{ flex: 1, overflow: 'auto' }}>
        {commits.length === 0 && <div style={{ color: '#555' }}>No commits captured yet.</div>}
        {commits.map((c) => (
          <div
            key={c.id}
            onClick={() => setSelected(c)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '3px 4px',
              cursor: 'pointer',
              borderRadius: 3,
              background: selected?.id === c.id ? '#2a2a4a' : 'transparent',
            }}
          >
            {c.wasted && <span style={{ color: '#ff4e42', fontSize: 10 }}>●</span>}
            <span style={{ flex: 1 }}>{c.componentName}</span>
            <span style={{ color: '#888', fontSize: 11 }}>{c.selfTime.toFixed(2)}ms</span>
          </div>
        ))}
      </div>
      {selected && (
        <div style={{ width: 200, borderLeft: '1px solid #333', paddingLeft: 8, overflow: 'auto' }}>
          <div style={{ marginBottom: 4, fontWeight: 'bold' }}>{selected.componentName}</div>
          <div style={{ color: '#888', fontSize: 11 }}>self: {selected.selfTime.toFixed(2)}ms</div>
          <div style={{ color: '#888', fontSize: 11 }}>total: {selected.totalTime.toFixed(2)}ms</div>
          <div style={{ color: '#888', fontSize: 11, marginBottom: 6 }}>
            {selected.wasted ? <span style={{ color: '#ff4e42' }}>wasted render</span> : 'necessary render'}
          </div>
          {selected.propChanges.length > 0 && (
            <>
              <div style={{ fontSize: 11, marginBottom: 2 }}>Prop changes:</div>
              {selected.propChanges.map((p) => (
                <div key={p.name} style={{ fontSize: 10, color: '#aaa', marginBottom: 2 }}>
                  <span style={{ color: '#e0e0e0' }}>{p.name}</span>:{' '}
                  {JSON.stringify(p.prev)} → {JSON.stringify(p.next)}
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
