import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        // Use happy-dom as the default environment for all tests
        environment: 'happy-dom',
        // Include test files from both test/ and src/ directories
        include: ['**/*.test.{ts,tsx}'],
        // Global test utilities
        globals: false,
    },
});
