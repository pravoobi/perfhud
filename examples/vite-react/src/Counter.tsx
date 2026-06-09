interface CounterProps {
  count: number;
  onIncrement: () => void;
}

export function Counter({ count, onIncrement }: CounterProps) {
  return (
    <div style={{ marginBottom: 16 }}>
      <button
        onClick={onIncrement}
        style={{ marginRight: 12, padding: '6px 16px', fontSize: 14, cursor: 'pointer' }}
      >
        Increment
      </button>
      <span style={{ fontSize: 14 }}>Count: <strong>{count}</strong></span>
    </div>
  );
}
