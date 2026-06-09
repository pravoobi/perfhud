import type { Session, ComponentCommit } from '@perfhud/shared';

export interface ComponentDelta {
  componentName: string;
  wastedRendersBefore: number;
  wastedRendersAfter: number;
  avgSelfTimeBefore: number;
  avgSelfTimeAfter: number;
}

export interface SessionDiff {
  sessionA: string;
  sessionB: string;
  componentDeltas: ComponentDelta[];
}

function groupByComponent(session: Session): Map<string, ComponentCommit[]> {
  const map = new Map<string, ComponentCommit[]>();
  for (const event of session.events) {
    if (event.kind !== 'component-commit') continue;
    const existing = map.get(event.componentName) ?? [];
    existing.push(event);
    map.set(event.componentName, existing);
  }
  return map;
}

function avg(nums: number[]): number {
  if (nums.length === 0) return 0;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

export function diffSessions(sessionA: Session, sessionB: Session): SessionDiff {
  const groupA = groupByComponent(sessionA);
  const groupB = groupByComponent(sessionB);
  const allNames = new Set([...groupA.keys(), ...groupB.keys()]);

  const deltas: ComponentDelta[] = [];
  for (const name of allNames) {
    const commitsA = groupA.get(name) ?? [];
    const commitsB = groupB.get(name) ?? [];

    deltas.push({
      componentName: name,
      wastedRendersBefore: commitsA.filter((c) => c.wasted).length,
      wastedRendersAfter: commitsB.filter((c) => c.wasted).length,
      avgSelfTimeBefore: avg(commitsA.map((c) => c.selfTime)),
      avgSelfTimeAfter: avg(commitsB.map((c) => c.selfTime)),
    });
  }

  return { sessionA: sessionA.id, sessionB: sessionB.id, componentDeltas: deltas };
}

export function formatDiff(diff: SessionDiff): string {
  const lines: string[] = [
    `Session diff: ${diff.sessionA} → ${diff.sessionB}`,
    '',
    'Component'.padEnd(40) + 'Wasted renders'.padEnd(20) + 'Avg self time',
    '-'.repeat(80),
  ];

  for (const d of diff.componentDeltas) {
    const wastedChange = d.wastedRendersAfter - d.wastedRendersBefore;
    const timeChange = d.avgSelfTimeAfter - d.avgSelfTimeBefore;
    const wastedStr = `${d.wastedRendersBefore} → ${d.wastedRendersAfter} (${wastedChange >= 0 ? '+' : ''}${wastedChange})`;
    const timeStr = `${d.avgSelfTimeBefore.toFixed(2)} → ${d.avgSelfTimeAfter.toFixed(2)}ms`;
    lines.push(d.componentName.padEnd(40) + wastedStr.padEnd(20) + timeStr);
  }

  return lines.join('\n');
}
