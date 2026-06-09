import { useState, useEffect } from 'react';

interface Post {
  id: number;
  title: string;
}

interface PostListProps {
  userId: number;
}

export function PostList({ userId }: PostListProps) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    // Real network request — visible in the network tab.
    fetch(`https://jsonplaceholder.typicode.com/posts?userId=${userId}&_limit=5`)
      .then((r) => r.json())
      .then((data: Post[]) => {
        setPosts(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [userId]);

  if (loading) {
    return <p style={{ color: '#888', fontSize: 14 }}>Loading posts…</p>;
  }

  return (
    <div>
      <h3 style={{ marginBottom: 8 }}>Posts (from network tab)</h3>
      <ul style={{ paddingLeft: 20 }}>
        {posts.map((p) => (
          <li key={p.id} style={{ marginBottom: 4, fontSize: 14 }}>
            {p.title}
          </li>
        ))}
      </ul>
    </div>
  );
}
