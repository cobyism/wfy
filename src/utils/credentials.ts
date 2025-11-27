import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { homedir } from 'os';

/**
 * Get the path to the credentials file
 * @param customPath Optional custom path for testing
 * @returns The absolute path to the credentials file
 */
export function getCredentialsPath(customPath?: string): string {
    if (customPath) {
        return customPath;
    }
    return join(homedir(), '.config', 'wfy', 'credentials');
}

/**
 * Ensure the credentials directory exists
 * @param credentialsPath Path to the credentials file
 */
export function ensureCredentialsDir(credentialsPath: string): void {
    const dir = dirname(credentialsPath);
    if (!existsSync(dir)) {
        mkdirSync(dir, { recursive: true });
    }
}

/**
 * Load the API key from the credentials file
 * @param credentialsPath Optional custom path for testing
 * @returns The API key or null if not found
 */
export function loadApiKey(credentialsPath?: string): string | null {
    const path = credentialsPath || getCredentialsPath();

    if (!existsSync(path)) {
        return null;
    }

    const content = readFileSync(path, 'utf-8').trim();

    if (content.length === 0) {
        return null;
    }

    return content;
}

/**
 * Save the API key to the credentials file
 * @param apiKey The API key to save
 * @param credentialsPath Optional custom path for testing
 */
export function saveApiKey(apiKey: string, credentialsPath?: string): void {
    const path = credentialsPath || getCredentialsPath();
    ensureCredentialsDir(path);
    writeFileSync(path, apiKey, 'utf-8');
}
