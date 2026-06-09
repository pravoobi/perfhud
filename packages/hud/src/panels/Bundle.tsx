/** @jsxImportSource preact */
import { useState, useEffect } from 'preact/hooks';

interface ModuleInfo {
  id: string;
  url: string;
  size: number;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface TileData extends ModuleInfo, Rect {}

function bisect(items: ModuleInfo[], rect: Rect, out: TileData[]): void {
  if (items.length === 0 || rect.w < 1 || rect.h < 1) return;
  if (items.length === 1) {
    out.push({ ...items[0], ...rect });
    return;
  }

  const total = items.reduce((s, m) => s + m.size, 0);
  let acc = 0;
  let split = 1;
  for (let i = 0; i < items.length - 1; i++) {
    acc += items[i].size;
    split = i + 1;
    if (acc * 2 >= total) break;
  }

  const leftRatio = items.slice(0, split).reduce((s, m) => s + m.size, 0) / total;

  if (rect.w >= rect.h) {
    const lw = rect.w * leftRatio;
    bisect(items.slice(0, split), { x: rect.x, y: rect.y, w: lw, h: rect.h }, out);
    bisect(items.slice(split), { x: rect.x + lw, y: rect.y, w: rect.w - lw, h: rect.h }, out);
  } else {
    const lh = rect.h * leftRatio;
    bisect(items.slice(0, split), { x: rect.x, y: rect.y, w: rect.w, h: lh }, out);
    bisect(items.slice(split), { x: rect.x, y: rect.y + lh, w: rect.w, h: rect.h - lh }, out);
  }
}

function shortLabel(url: string, maxLen = 28): string {
  // Show package name for node_modules, short path for app code
  const nm = url.match(/@?[^/@][^/]*/);
  if (url.includes('node_modules') || url.startsWith('/@')) {
    const pkg = url.match(/(?:node_modules\/|@id\/)(@?[^/]+(?:\/[^/]+)?)/);
    if (pkg) return pkg[1].length <= maxLen ? pkg[1] : pkg[1].slice(0, maxLen) + '…';
  }
  return url.length <= maxLen ? url : '…' + url.slice(-(maxLen - 1));
}

function tileColor(url: string): string {
  if (url.includes('node_modules') || url.startsWith('/@')) return '#2a3a5a';
  if (url.endsWith('.css')) return '#2a4a3a';
  return '#1e3a4a';
}

function fmt(bytes: number): string {
  if (bytes >= 1024) return (bytes / 1024).toFixed(1) + 'kb';
  return bytes + 'b';
}

export function BundlePanel() {
  const [modules, setModules] = useState<ModuleInfo[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hovered, setHovered] = useState<ModuleInfo | null>(null);

  useEffect(() => {
    fetch('/__perfhud/api/bundle')
      .then((r) => r.json())
      .then((data: { modules: ModuleInfo[] }) => setModules(data.modules))
      .catch((e) => setError(String(e)));
  }, []);

  if (error) return <div style={{ color: '#ff4e42', padding: 8 }}>Failed to load bundle data: {error}</div>;
  if (!modules) return <div style={{ color: '#555', padding: 8 }}>Loading bundle data…</div>;

  const significant = modules.filter((m) => m.size >= 200).slice(0, 120);
  const total = significant.reduce((s, m) => s + m.size, 0);

  const W = 580;
  const H = 220;
  const tiles: TileData[] = [];
  bisect(significant, { x: 0, y: 0, w: W, h: H }, tiles);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, color: '#888', fontSize: 11 }}>
        <span>{significant.length} modules</span>
        <span>total (transformed): {fmt(total)}</span>
      </div>
      <svg
        width="100%"
        viewBox={`0 0 ${W} ${H}`}
        style={{ display: 'block', cursor: 'default' }}
        onMouseLeave={() => setHovered(null)}
      >
        {tiles.map((t) => (
          <g key={t.id} onMouseEnter={() => setHovered(t)}>
            <rect
              x={t.x + 1}
              y={t.y + 1}
              width={Math.max(0, t.w - 2)}
              height={Math.max(0, t.h - 2)}
              fill={hovered?.id === t.id ? '#3a5a8a' : tileColor(t.url)}
              stroke="#0d1117"
              stroke-width="1"
              rx="2"
            />
            {t.w > 50 && t.h > 18 && (
              <text
                x={t.x + t.w / 2}
                y={t.y + t.h / 2 + 4}
                text-anchor="middle"
                fill="#a0b0c0"
                font-size="10"
                font-family="monospace"
              >
                {shortLabel(t.url, Math.floor(t.w / 6))}
              </text>
            )}
          </g>
        ))}
      </svg>
      {hovered && (
        <div style={{ marginTop: 4, fontSize: 11, color: '#888', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          <span style={{ color: '#e0e0e0' }}>{hovered.url}</span>
          {'  '}
          <span style={{ color: '#0cce6b' }}>{fmt(hovered.size)}</span>
        </div>
      )}
    </div>
  );
}
