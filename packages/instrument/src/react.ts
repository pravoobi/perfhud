import { emit } from './bus.js';
import { getComponentName } from './fiber-types.js';
import type { FiberNode } from './fiber-types.js';
import { detectWaste } from './waste-detector.js';
import type { ComponentCommit } from '@perfhud/shared';

let idCounter = 0;

function walkFiber(fiber: FiberNode | null, commits: ComponentCommit[], ts: number): void {
  if (!fiber) return;

  // React 18: subtreeFlags aggregates all flags in the subtree.
  // If both are zero, neither this fiber nor any descendant committed work — skip.
  if (fiber.flags === 0 && fiber.subtreeFlags === 0) return;

  const name = getComponentName(fiber);
  if (name && fiber.flags !== 0) {
    const prevProps = fiber.alternate?.memoizedProps ?? null;
    const nextProps = fiber.memoizedProps;
    const { wasted, changes } = detectWaste(prevProps, nextProps);

    commits.push({
      id: `commit-${++idCounter}`,
      kind: 'component-commit',
      timestamp: ts,
      componentName: name,
      // selfBaseDuration is reliable in dev builds; actualDuration can be 0 in
      // concurrent mode when a fiber bails out before painting
      selfTime: fiber.selfBaseDuration ?? 0,
      totalTime: fiber.actualDuration ?? fiber.selfBaseDuration ?? 0,
      wasted,
      propChanges: changes,
      producedDomChange: (fiber.flags & 0b110) !== 0,
    });
  }

  walkFiber(fiber.child, commits, ts);
  walkFiber(fiber.sibling, commits, ts);
}

function processRoot(root: unknown): void {
  const rootFiber = (root as Record<string, unknown>)['current'] as FiberNode | null;
  if (!rootFiber) return;
  const commits: ComponentCommit[] = [];
  const ts = Date.now();
  walkFiber(rootFiber, commits, ts);
  for (const commit of commits) {
    emit(commit);
  }
}

export function initReact(): void {
  const g = globalThis as Record<string, unknown>;
  const hook = g['__REACT_DEVTOOLS_GLOBAL_HOOK__'] as Record<string, unknown> | undefined;
  if (!hook) return;

  // Drain commits that arrived before this module loaded (initial React render).
  // The vite plugin injects an early sync script that buffers them into this array.
  const pending = g['__PERFHUD_COMMITS__'] as unknown[][] | undefined;
  if (pending) {
    for (const [root] of pending) {
      try {
        processRoot(root);
      } catch {
        // ignore
      }
    }
    pending.length = 0;
  }

  // Replace the buffering handler with a direct emit handler.
  // Keep a ref to the original so React DevTools extension still works.
  const original = hook['onCommitFiberRoot'] as ((...a: unknown[]) => void) | undefined;
  hook['onCommitFiberRoot'] = (rendererID: unknown, root: unknown, ...rest: unknown[]) => {
    if (original) original.call(hook, rendererID, root, ...rest);
    try {
      processRoot(root);
    } catch {
      // never crash the host app
    }
  };
}
