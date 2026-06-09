// React fiber internals are not publicly typed.
// This shim provides the minimum surface we read from fiber nodes.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyFiber = any;

export interface FiberNode {
  type: unknown;
  memoizedProps: Record<string, unknown> | null;
  memoizedState: unknown;
  alternate: FiberNode | null;
  child: FiberNode | null;
  sibling: FiberNode | null;
  actualDuration: number;
  actualStartTime: number;
  selfBaseDuration: number;
  treeBaseDuration: number;
  flags: number;
  subtreeFlags: number;
  tag: number;
}

// Fiber tag for function/class components (matches React source)
export const HOST_COMPONENT_TAG = 5;
export const FUNCTION_COMPONENT_TAG = 0;
export const CLASS_COMPONENT_TAG = 1;
export const FORWARD_REF_TAG = 11;
export const MEMO_TAG = 14;

export function getComponentName(fiber: FiberNode): string | null {
  const { type } = fiber;
  if (!type) return null;
  if (typeof type === 'string') return type;
  if (typeof type === 'function') return type.displayName ?? type.name ?? null;
  if (typeof type === 'object' && type !== null) {
    const obj = type as Record<string, unknown>;
    // ForwardRef, Memo
    if (typeof obj['displayName'] === 'string') return obj['displayName'];
    if (typeof obj['render'] === 'function') {
      const render = obj['render'] as { displayName?: string; name?: string };
      return render.displayName ?? render.name ?? null;
    }
  }
  return null;
}
