/** @jsxImportSource preact */
import { useState } from 'preact/hooks';
import { VitalsPanel } from './panels/Vitals.js';
import { ComponentsPanel } from './panels/Components.js';
import { NetworkPanel } from './panels/Network.js';
import { BundlePanel } from './panels/Bundle.js';
import { SessionsPanel } from './panels/Sessions.js';
import { useSession } from './useSession.js';

type Tab = 'vitals' | 'components' | 'network' | 'bundle' | 'sessions';

export function App() {
  const [activeTab, setActiveTab] = useState<Tab>('vitals');
  const [minimised, setMinimised] = useState(false);
  const sessionId = useSession();

  if (minimised) {
    return (
      <div
        style={{
          position: 'fixed',
          bottom: 8,
          right: 8,
          background: '#1a1a2e',
          color: '#fff',
          padding: '4px 12px',
          borderRadius: 999,
          fontSize: 12,
          cursor: 'pointer',
          pointerEvents: 'all',
          userSelect: 'none',
        }}
        onClick={() => setMinimised(false)}
      >
        PerfHUD
      </div>
    );
  }

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        height: 320,
        background: '#1a1a2e',
        color: '#e0e0e0',
        fontFamily: 'monospace',
        fontSize: 12,
        display: 'flex',
        flexDirection: 'column',
        pointerEvents: 'all',
        borderTop: '2px solid #4a4a8a',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', padding: '4px 8px', borderBottom: '1px solid #333', gap: 4 }}>
        {(['vitals', 'components', 'network', 'bundle', 'sessions'] as Tab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              background: activeTab === tab ? '#4a4a8a' : 'transparent',
              color: '#e0e0e0',
              border: 'none',
              padding: '2px 10px',
              borderRadius: 4,
              cursor: 'pointer',
              fontSize: 12,
            }}
          >
            {tab}
          </button>
        ))}
        <button
          onClick={() => setMinimised(true)}
          style={{ marginLeft: 'auto', background: 'transparent', color: '#888', border: 'none', cursor: 'pointer', fontSize: 14 }}
        >
          ×
        </button>
      </div>
      <div style={{ flex: 1, overflow: 'auto', padding: 8 }}>
        {activeTab === 'vitals' && <VitalsPanel />}
        {activeTab === 'components' && <ComponentsPanel />}
        {activeTab === 'network' && <NetworkPanel />}
        {activeTab === 'bundle' && <BundlePanel />}
        {activeTab === 'sessions' && <SessionsPanel currentSessionId={sessionId} />}
      </div>
    </div>
  );
}
