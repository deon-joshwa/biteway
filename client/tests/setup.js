import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, vi } from 'vitest';
import { installFakeApi } from './helpers/fakeApi.js';

// Every component test renders against the real service layer with fetch
// stubbed at the HTTP boundary (tests/helpers/fakeApi.js, api.md shapes).
beforeEach(() => {
  installFakeApi();
});

afterEach(() => {
  vi.unstubAllGlobals();
});
