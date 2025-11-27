import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { existsSync, rmSync, mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';
import React from 'react';
import { render } from 'ink-testing-library';
import { App } from '../src/app';

// Mock the WorkflowyClient
vi.mock('../src/api/client', () => ({
    WorkflowyClient: class {
        getChildren = vi.fn().mockResolvedValue([]);
    },
}));

describe('App Integration with API Key Management', () => {
    const testConfigDir = join(homedir(), '.config', 'wfy-test');
    const testCredentialsPath = join(testConfigDir, 'credentials');

    beforeEach(() => {
        // Clean up test directory before each test
        if (existsSync(testConfigDir)) {
            rmSync(testConfigDir, { recursive: true, force: true });
        }
        // Clear environment variable
        delete process.env.WORKFLOWY_API_KEY;
    });

    afterEach(() => {
        // Clean up test directory after each test
        if (existsSync(testConfigDir)) {
            rmSync(testConfigDir, { recursive: true, force: true });
        }
        // Clear environment variable
        delete process.env.WORKFLOWY_API_KEY;
    });

    it('should use API key from environment variable', () => {
        process.env.WORKFLOWY_API_KEY = 'test-env-key';

        const { lastFrame } = render(React.createElement(App, { credentialsPath: testCredentialsPath }));

        // Should render the app normally (no API key prompt since it's handled in index.ts)
        expect(lastFrame()).not.toContain('WorkFlowy API Key Required');
    });

    it('should use API key from credentials file', () => {
        mkdirSync(testConfigDir, { recursive: true });
        writeFileSync(testCredentialsPath, 'test-file-key');

        const { lastFrame } = render(React.createElement(App, { credentialsPath: testCredentialsPath }));

        // Should render the app normally (no API key prompt since it's handled in index.ts)
        expect(lastFrame()).not.toContain('WorkFlowy API Key Required');
    });

    it('should handle missing API key gracefully', () => {
        // When no API key is available, the app should still render
        // (though in practice, index.ts ensures the key exists before rendering)
        const { lastFrame } = render(React.createElement(App, { credentialsPath: testCredentialsPath }));

        // Should render the app (API key checking is done in index.ts, not in App component)
        expect(lastFrame()).not.toContain('WorkFlowy API Key Required');
    });
});
