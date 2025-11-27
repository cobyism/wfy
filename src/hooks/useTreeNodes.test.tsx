import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render } from 'ink-testing-library';
import { Text } from 'ink';
import { useTreeNodes } from './useTreeNodes';
import { WorkflowyClient } from '../api/client';
import type { WorkflowyNode } from '../types/workflowy';

// Mock WorkflowyClient
const mockListNodes = vi.fn();
const mockClient = {
    listNodes: mockListNodes,
} as unknown as WorkflowyClient;

// Test Component to consume the hook
const TestComponent = ({ rootId }: { rootId: string }) => {
    const { visibleNodes } = useTreeNodes(mockClient, rootId);
    return (
        <Text>
            {JSON.stringify(visibleNodes.map(n => ({
                id: n.node.id,
                hasChildren: n.hasChildren
            })))}
        </Text>
    );
};

describe('useTreeNodes', () => {
    it('correctly identifies nodes with children', async () => {
        // Setup mock data
        const rootId = 'root';
        const childWithChildren: WorkflowyNode = {
            id: 'child1',
            name: 'Child 1',
            note: null,
            priority: 0,
            data: {},
            createdAt: 0,
            modifiedAt: 0,
            completedAt: null,
            numChildren: 5 // Explicitly has children
        };
        const childWithoutChildren: WorkflowyNode = {
            id: 'child2',
            name: 'Child 2',
            note: null,
            priority: 1,
            data: {},
            createdAt: 0,
            modifiedAt: 0,
            completedAt: null,
            numChildren: 0 // Explicitly no children
        };
        const childUndefinedChildren: WorkflowyNode = {
            id: 'child3',
            name: 'Child 3',
            note: null,
            priority: 2,
            data: {},
            createdAt: 0,
            modifiedAt: 0,
            completedAt: null,
            // numChildren undefined - will trigger background check
        };

        // Initial fetch
        mockListNodes.mockResolvedValueOnce({
            nodes: [childWithChildren, childWithoutChildren, childUndefinedChildren]
        });

        // Background check for child3 (numChildren undefined)
        mockListNodes.mockResolvedValueOnce({
            nodes: [{ id: 'grandchild', name: 'Grandchild', priority: 0, createdAt: 0, modifiedAt: 0, completedAt: null, note: null, data: {} }]
        });

        const { lastFrame } = render(<TestComponent rootId={rootId} />);

        // Wait for initial fetch and background check to complete
        await new Promise(resolve => setTimeout(resolve, 300));

        const output = lastFrame();
        const nodes = JSON.parse(output || '[]');

        const child1 = nodes.find((n: any) => n.id === 'child1');
        const child2 = nodes.find((n: any) => n.id === 'child2');
        const child3 = nodes.find((n: any) => n.id === 'child3');

        expect(child1?.hasChildren).toBe(true);
        expect(child2?.hasChildren).toBe(false);
        expect(child3?.hasChildren).toBe(true); // Now true after background check finds children

    });
});
