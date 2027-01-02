import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, vi } from 'vitest';
import { installFakeApi } from './helpers/fakeApi.js';

// localStorage polyfill for vitest (Node.js environment)
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => { store[key] = String(value); },
    removeItem: (key) => { delete store[key]; },
    clear: () => { store = {}; },
    get length() { return Object.keys(store).length; },
    key: (i) => Object.keys(store)[i] || null,
  };
})();

Object.defineProperty(globalThis, 'localStorage', { value: localStorageMock, writable: true });

// Every component test renders against the real service layer with fetch
// stubbed at the HTTP boundary (tests/helpers/fakeApi.js, api.md shapes).
beforeEach(() => {
  installFakeApi();
});

afterEach(() => {
  vi.unstubAllGlobals();
});
