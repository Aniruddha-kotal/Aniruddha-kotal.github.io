import '@testing-library/jest-dom/vitest';
import { REDUCED, mockMatchMedia } from './src/test-utils';

// jsdom has no matchMedia. By default tests behave like a user who prefers reduced motion, so
// animation libraries stay out of unrelated tests. Tests that need motion call mockMatchMedia().
mockMatchMedia(REDUCED);
