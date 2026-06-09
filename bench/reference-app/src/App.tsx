import { useState, memo } from 'react';

const StableItem = memo(function StableItem({ id }: { id: number }) {
  return <li data-testid={`item-${id}`}>item {id}</li>;
});

function UnstableChild({ count }: { count: number }) {
  return <span data-testid="count">{count}</span>;
}

function Level3({ count }: { count: number }) {
  return <UnstableChild count={count} />;
}
function Level2({ count }: { count: number }) {
  return <Level3 count={count} />;
}
function Level1({ count }: { count: number }) {
  return <Level2 count={count} />;
}

export function App() {
  const [count, setCount] = useState(0);
  const items = Array.from({ length: 50 }, (_, i) => i);

  return (
    <div>
      <button
        id="increment"
        data-testid="increment"
        onClick={() => setCount((c) => c + 1)}
      >
        increment
      </button>
      <Level1 count={count} />
      <ul>
        {items.map((i) => (
          <StableItem key={i} id={i} />
        ))}
      </ul>
    </div>
  );
}
