// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';
import { ensureApiKey } from '../src/utils/apiKeyInit';

describe('API Key Initialization', () => {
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

    it('should return API key from environment variable if set', async () => {
        process.env.WORKFLOWY_API_KEY = 'env-api-key-123';
        const apiKey = await ensureApiKey(testCredentialsPath);
        expect(apiKey).toBe('env-api-key-123');
    });

    it('should return API key from credentials file if it exists', async () => {
        mkdirSync(testConfigDir, { recursive: true });
        writeFileSync(testCredentialsPath, 'file-api-key-456');

        const apiKey = await ensureApiKey(testCredentialsPath);
        expect(apiKey).toBe('file-api-key-456');
    });

    it('should prefer environment variable over credentials file', async () => {
        process.env.WORKFLOWY_API_KEY = 'env-key';
        mkdirSync(testConfigDir, { recursive: true });
        writeFileSync(testCredentialsPath, 'file-key');

        const apiKey = await ensureApiKey(testCredentialsPath);
        expect(apiKey).toBe('env-key');
    });

    it('should prompt user and save API key if neither environment nor file exists', async () => {
        // Mock readline to simulate user input
        const mockQuestion = vi.fn((query: string, callback: (answer: string) => void) => {
            callback('prompted-api-key-789');
        });

        const mockReadlineFactory = {
            createInterface: vi.fn(() => ({
                question: mockQuestion,
                close: vi.fn(),
            })),
        };

        const apiKey = await ensureApiKey(testCredentialsPath, mockReadlineFactory);

        expect(apiKey).toBe('prompted-api-key-789');
        expect(existsSync(testCredentialsPath)).toBe(true);
        const savedKey = await import('fs').then(fs => fs.readFileSync(testCredentialsPath, 'utf-8'));
        expect(savedKey).toBe('prompted-api-key-789');
        expect(mockQuestion).toHaveBeenCalled();
    });

    it('should retry prompt if empty input is provided', async () => {
        let callCount = 0;
        const mockQuestion = vi.fn((query: string, callback: (answer: string) => void) => {
            callCount++;
            if (callCount === 1) {
                callback(''); // Empty input
            } else {
                callback('valid-api-key');
            }
        });

        const mockReadlineFactory = {
            createInterface: vi.fn(() => ({
                question: mockQuestion,
                close: vi.fn(),
            })),
        };

        const apiKey = await ensureApiKey(testCredentialsPath, mockReadlineFactory);

        expect(apiKey).toBe('valid-api-key');
        expect(mockQuestion).toHaveBeenCalledTimes(2);
    });

    it('should trim whitespace from prompted API key', async () => {
        const mockQuestion = vi.fn((query: string, callback: (answer: string) => void) => {
            callback('  trimmed-key  ');
        });

        const mockReadlineFactory = {
            createInterface: vi.fn(() => ({
                question: mockQuestion,
                close: vi.fn(),
            })),
        };

        const apiKey = await ensureApiKey(testCredentialsPath, mockReadlineFactory);

        expect(apiKey).toBe('trimmed-key');
        const savedKey = await import('fs').then(fs => fs.readFileSync(testCredentialsPath, 'utf-8'));
        expect(savedKey).toBe('trimmed-key');
    });
});

