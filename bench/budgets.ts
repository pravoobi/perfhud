export const BUDGETS = {
  instrumentationOverheadP95Ms: 0.5,
  ringBufferMemoryMB: 4,
  overlayFrameTimeMs: 8,
  startupOverheadMs: 50,
} as const;

// 10% over budget blocks merge
export const REGRESSION_THRESHOLD = 1.10;
