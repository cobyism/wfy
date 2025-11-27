import React from 'react';
import { Box, Text } from 'ink';

import type { PathItem } from '../hooks/useNavigation';
import { Fragment } from 'react';

interface HeaderProps {
    path?: PathItem[];
}

export const Header = ({ path = [] }: HeaderProps) => {
    return (
        <Box borderStyle="double" borderColor="blue" paddingX={1}>
            <Text bold color="blue">WFY</Text>
            {path.length > 0 && (
                <Box marginLeft={2}>
                    {path.map((item, index) => (
                        <Fragment key={index}>
                            {index > 0 && <Text color="gray"> {'>'} </Text>}
                            <Text color={index === path.length - 1 ? 'white' : 'gray'}>
                                {item.name}
                            </Text>
                        </Fragment>
                    ))}
                </Box>
            )}
        </Box>
    );
};
