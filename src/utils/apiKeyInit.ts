import * as readline from 'readline';
import { loadApiKey, saveApiKey, getCredentialsPath } from './credentials';

interface ReadlineInterface {
    question(query: string, callback: (answer: string) => void): void;
    close(): void;
}

interface ReadlineFactory {
    createInterface(options: {
        input: NodeJS.ReadableStream;
        output: NodeJS.WritableStream;
    }): ReadlineInterface;
}

const defaultReadlineFactory: ReadlineFactory = {
    createInterface: (options) => readline.createInterface(options) as ReadlineInterface,
};

/**
 * Ensure an API key is available by checking environment, credentials file, or prompting the user
 * @param credentialsPath Optional custom path for testing
 * @param readlineFactory Optional readline factory for testing
 * @returns The API key
 */
export async function ensureApiKey(
    credentialsPath?: string,
    readlineFactory: ReadlineFactory = defaultReadlineFactory
): Promise<string> {
    const path = credentialsPath || getCredentialsPath();

    // 1. Check environment variable first
    const envKey = process.env.WORKFLOWY_API_KEY;
    if (envKey && envKey.trim().length > 0) {
        return envKey.trim();
    }

    // 2. Check credentials file
    const fileKey = loadApiKey(path);
    if (fileKey) {
        return fileKey;
    }

    // 3. Prompt user for API key
    return new Promise<string>((resolve) => {
        const rl = readlineFactory.createInterface({
            input: process.stdin,
            output: process.stdout,
        });

        const askForApiKey = () => {
            rl.question('Please enter your WorkFlowy API key: ', (answer) => {
                const trimmedKey = answer.trim();
                if (trimmedKey.length === 0) {
                    console.log('API key cannot be empty. Please try again.');
                    askForApiKey();
                } else {
                    saveApiKey(trimmedKey, path);
                    rl.close();
                    resolve(trimmedKey);
                }
            });
        };

        askForApiKey();
    });
}

