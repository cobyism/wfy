# Test Configuration

This project uses **Vitest** as its test runner, not Bun's native test runner.

## Running Tests

**Always use one of these commands:**

```bash
# Run all tests once (CI mode)
bun run test

# Run tests in watch mode (development)
bun run test:watch
```

**⚠️ DO NOT use `bun test` directly** - it will attempt to use Bun's native test runner which has different behavior and will cause test failures due to missing environment setup.

## Why Vitest?

- Better React Testing Library integration
- Configurable test environments (happy-dom for DOM testing)
- Consistent behavior across different environments
- Better mocking capabilities

## Test Environment

Tests use `happy-dom` as the DOM environment, configured in `vitest.config.ts`. Individual test files can override this with:

```typescript
// @vitest-environment node
```

For tests that don't need DOM access.
