// Shim jest global for jest-canvas-mock compatibility under vitest
// This must run before jest-canvas-mock is imported
import { vi } from 'vitest';
if (typeof globalThis.jest === 'undefined') {
  globalThis.jest = {
    fn: vi.fn.bind(vi),
    spyOn: vi.spyOn.bind(vi),
    mock: vi.mock.bind(vi),
    isMockFunction: vi.isMockFunction.bind(vi),
    clearAllMocks: vi.clearAllMocks.bind(vi),
    resetAllMocks: vi.resetAllMocks.bind(vi),
    restoreAllMocks: vi.restoreAllMocks.bind(vi),
  };
}
