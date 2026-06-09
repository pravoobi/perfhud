import { memo } from 'react';

interface UserCardProps {
  name: string;
  getLabel: () => string;
}

// memo'd — but App passes a new getLabel ref on every render, so this always
// re-renders despite the same visible output. PerfHUD shows this in red.
export const UserCard = memo(function UserCard({ name, getLabel }: UserCardProps) {
  return (
    <div style={{ border: '1px solid #ddd', borderRadius: 6, padding: '10px 14px', marginBottom: 16, display: 'inline-block' }}>
      <strong>{name}</strong>
      <span style={{ marginLeft: 10, color: '#888', fontSize: 13 }}>{getLabel()}</span>
    </div>
  );
});
