import React, { useState, useEffect } from 'react';
import { Box, Text } from 'ink';
import TextInput from 'ink-text-input';

interface ApiKeyPromptProps {
    onSubmit: (apiKey: string) => void;
}

export const ApiKeyPrompt: React.FC<ApiKeyPromptProps> = ({ onSubmit }) => {
    const [apiKey, setApiKey] = useState('');

    const handleSubmit = () => {
        const trimmedKey = apiKey.trim();
        if (trimmedKey.length > 0) {
            onSubmit(trimmedKey);
        }
    };

    return (
        <Box flexDirection="column" padding={1}>
            <Text bold color="yellow">
                WorkFlowy API Key Required
            </Text>
            <Box marginTop={1}>
                <Text>
                    No API key found in environment or credentials file.
                </Text>
            </Box>
            <Box marginTop={1}>
                <Text>
                    Please enter your WorkFlowy API key:
                </Text>
            </Box>
            <Box marginTop={1}>
                <Text color="gray">API Key: </Text>
                <TextInput
                    value={apiKey}
                    onChange={setApiKey}
                    onSubmit={handleSubmit}
                    placeholder="Enter your API key..."
                />
            </Box>
            <Box marginTop={1}>
                <Text dimColor>
                    Your API key will be saved to ~/.config/wfy/credentials
                </Text>
            </Box>
        </Box>
    );
};
