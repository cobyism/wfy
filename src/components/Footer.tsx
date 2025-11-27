import React from 'react';
import { Box, Text } from 'ink';

export const Footer = () => {
    return (
        <Box borderStyle="single" borderColor="gray" paddingX={1}>
            <Text color="gray">Press '?' for help, 'q' to quit</Text>
        </Box>
    );
};
