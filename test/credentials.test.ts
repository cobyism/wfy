import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { existsSync, mkdirSync, rmSync, writeFileSync, readFileSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';
import {
    getCredentialsPath,
    loadApiKey,
    saveApiKey,
    ensureCredentialsDir,
} from '../src/utils/credentials';

describe('Credentials Management', () => {
    const testConfigDir = join(homedir(), '.config', 'wfy-test');
    const testCredentialsPath = join(testConfigDir, 'credentials');

    beforeEach(() => {
        // Clean up test directory before each test
        if (existsSync(testConfigDir)) {
            rmSync(testConfigDir, { recursive: true, force: true });
        }
    });

    afterEach(() => {
        // Clean up test directory after each test
        if (existsSync(testConfigDir)) {
            rmSync(testConfigDir, { recursive: true, force: true });
        }
    });

    describe('getCredentialsPath', () => {
        it('should return the correct credentials file path', () => {
            const path = getCredentialsPath();
            expect(path).toBe(join(homedir(), '.config', 'wfy', 'credentials'));
        });

        it('should return custom path when provided', () => {
            const customPath = join(testConfigDir, 'credentials');
            const path = getCredentialsPath(customPath);
            expect(path).toBe(customPath);
        });
    });

    describe('ensureCredentialsDir', () => {
        it('should create the credentials directory if it does not exist', () => {
            expect(existsSync(testConfigDir)).toBe(false);
            ensureCredentialsDir(testCredentialsPath);
            expect(existsSync(testConfigDir)).toBe(true);
        });

        it('should not throw if directory already exists', () => {
            mkdirSync(testConfigDir, { recursive: true });
            expect(() => ensureCredentialsDir(testCredentialsPath)).not.toThrow();
        });
    });

    describe('loadApiKey', () => {
        it('should return null if credentials file does not exist', () => {
            const apiKey = loadApiKey(testCredentialsPath);
            expect(apiKey).toBeNull();
        });

        it('should return the API key from credentials file', () => {
            mkdirSync(testConfigDir, { recursive: true });
            writeFileSync(testCredentialsPath, 'test-api-key-12345');

            const apiKey = loadApiKey(testCredentialsPath);
            expect(apiKey).toBe('test-api-key-12345');
        });

        it('should trim whitespace from the API key', () => {
            mkdirSync(testConfigDir, { recursive: true });
            writeFileSync(testCredentialsPath, '  test-api-key-with-spaces  \n');

            const apiKey = loadApiKey(testCredentialsPath);
            expect(apiKey).toBe('test-api-key-with-spaces');
        });

        it('should return null if credentials file is empty', () => {
            mkdirSync(testConfigDir, { recursive: true });
            writeFileSync(testCredentialsPath, '');

            const apiKey = loadApiKey(testCredentialsPath);
            expect(apiKey).toBeNull();
        });

        it('should return null if credentials file contains only whitespace', () => {
            mkdirSync(testConfigDir, { recursive: true });
            writeFileSync(testCredentialsPath, '   \n  \t  ');

            const apiKey = loadApiKey(testCredentialsPath);
            expect(apiKey).toBeNull();
        });
    });

    describe('saveApiKey', () => {
        it('should create directory and save API key to credentials file', () => {
            expect(existsSync(testConfigDir)).toBe(false);

            saveApiKey('my-secret-key', testCredentialsPath);

            expect(existsSync(testCredentialsPath)).toBe(true);
            const savedKey = readFileSync(testCredentialsPath, 'utf-8');
            expect(savedKey).toBe('my-secret-key');
        });

        it('should overwrite existing credentials file', () => {
            mkdirSync(testConfigDir, { recursive: true });
            writeFileSync(testCredentialsPath, 'old-key');

            saveApiKey('new-key', testCredentialsPath);

            const savedKey = readFileSync(testCredentialsPath, 'utf-8');
            expect(savedKey).toBe('new-key');
        });

        it('should save API key without extra whitespace', () => {
            saveApiKey('clean-key', testCredentialsPath);

            const savedKey = readFileSync(testCredentialsPath, 'utf-8');
            expect(savedKey).toBe('clean-key');
            expect(savedKey).not.toContain('\n');
        });
    });
});
