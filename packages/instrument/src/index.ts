import { initVitals } from './vitals.js';
import { initReact } from './react.js';
import { initNetwork } from './network.js';

export { initVitals, initReact, initNetwork };
export { emit, subscribe } from './bus.js';

export function initAll(): void {
  initVitals();
  initReact();
  initNetwork();
}
