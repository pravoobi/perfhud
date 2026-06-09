import { useState, useCallback } from 'react';
import { Counter } from './Counter.js';
import { UserCard } from './UserCard.js';
import { PostList } from './PostList.js';

export function App() {
  const [count, setCount] = useState(0);

  // Intentional wasted render: new function ref on every render causes
  // UserCard to re-render even though it's wrapped in memo.
  // Fix: wrap in useCallback — PerfHUD will show the wasted commit.
  const getLabel = () => `click #${count}`;

  const increment = useCallback(() => setCount((c) => c + 1), []);

  return (
    <div style={{ fontFamily: 'sans-serif', padding: 24, maxWidth: 700 }}>
      <h1>PerfHUD Demo</h1>
      <p style={{ color: '#555' }}>
        The overlay is docked at the bottom. Click <strong>Increment</strong>{' '}
        and watch the <strong>components</strong> tab — <code>UserCard</code>{' '}
        will be marked as a wasted rerender.
      </p>

      <Counter count={count} onIncrement={increment} />

      {/* memo'd but receives a new getLabel reference on every render → wasted */}
      <UserCard name="Alice" getLabel={getLabel} />

      {/* makes real network requests — visible in the network tab */}
      <PostList userId={1} />
    </div>
  );
}
