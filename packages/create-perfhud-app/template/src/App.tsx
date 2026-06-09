import { useState } from 'react';

export function App() {
  const [count, setCount] = useState(0);

  return (
    <div style={{ fontFamily: 'sans-serif', padding: 32 }}>
      <h1>PerfHUD App</h1>
      <p>
        The PerfHUD overlay is docked at the bottom of this page.
        <br />
        Press <kbd>Ctrl+Shift+P</kbd> to toggle it.
      </p>
      <button onClick={() => setCount((c) => c + 1)}>
        count is {count}
      </button>
      <p style={{ color: '#888', fontSize: 14, marginTop: 24 }}>
        Click the button and watch the <strong>components</strong> and{' '}
        <strong>vitals</strong> tabs update in real time.
      </p>
    </div>
  );
}
