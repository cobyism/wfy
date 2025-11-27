---
description: Test-Driven Development (TDD) Workflow for Feature Development and Bug Fixes
---

This workflow ensures that all changes are verified by tests before implementation is considered complete.

1. **Identify Requirement**: Understand the feature to be implemented or the bug to be fixed.
2. **Write Failing Test**:
   - Create a new test file in `test/` or add to an existing one.
   - The test should clearly assert the expected behavior.
   - For bugs, this is a reproduction case.
   - For features, this is a specification.
3. **Verify Failure**:
   - Run the tests to confirm the new test fails.
   - Command: `bun run test`
   - **Crucial**: Ensure the failure reason is what you expect (e.g., "AssertionError" or "Function not found", not a syntax error).
4. **Implement Solution**:
   - Write the minimum code necessary to make the test pass.
   - Modify `src/` files as needed.
5. **Verify Success**:
   - Run the tests again.
   - Command: `bun run test`
   - Ensure all tests pass, including the new one.
6. **Refactor (Optional)**:
   - Clean up the code if needed, ensuring tests still pass.
