import { loadApiKey, saveApiKey, getCredentialsPath } from './credentials';

/**
 * Get the API key from environment, credentials file, or prompt the user
 * @param credentialsPath Optional custom path for testing
 * @param promptFn Function to prompt the user for API key
 * @returns The API key
 */
export async function getApiKey(
  credentialsPath?: string,
  promptFn?: () => Promise<string>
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
  if (!promptFn) {
    throw new Error('No API key found and no prompt function provided');
  }

  let apiKey = '';
  while (!apiKey || apiKey.trim().length === 0) {
    apiKey = (await promptFn()).trim();
  }

  // Save the API key for future use
  saveApiKey(apiKey, path);

  return apiKey;
}
