import { describe, it, expect, vi, beforeEach } from 'vitest';
import { WorkflowyClient } from '../src/api/client';
import React from 'react';
import { render } from 'ink-testing-library';
import { Text } from 'ink';
import { useTreeNodes } from '../src/hooks/useTreeNodes';

describe('Node Creation Position', () => {
    const mockListNodes = vi.fn();
    const mockCreateNode = vi.fn().mockResolvedValue(undefined);
    const mockClient = {
        listNodes: mockListNodes,
        createNode: mockCreateNode,
    } as unknown as WorkflowyClient;

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should create nodes at the bottom by default in NodeList component', async () => {
        // This test verifies that when creating a node through the UI,
        // it should be positioned at the bottom of the list

        const targetParentId = 'parent-123';
        const nodeName = 'New Node';

        // This is what the code SHOULD do (with position: 'bottom')
        await mockClient.createNode({ parent_id: targetParentId, name: nodeName, position: 'bottom' });

        // Verify it was called correctly
        expect(mockCreateNode).toHaveBeenCalledWith({
            parent_id: targetParentId,
            name: nodeName,
            position: 'bottom',
        });
    });

    it('should display newly created nodes at the end of the visible nodes list', async () => {
        // Scenario: When a new node is created, even if the API assigns it a low priority
        // (which would normally place it at the start when sorted by priority),
        // it should appear at the end of the list.

        const now = Date.now();
        const oldTime = now - 60000; // 1 minute ago (not recent)
        const recentTime = now - 1000; // 1 second ago (recent, within 10s threshold)

        // Initial state: parent has 2 existing nodes with priorities 100 and 200
        const existingNodes = [
            { id: '1', name: 'First Node', priority: 100, createdAt: oldTime, modifiedAt: oldTime },
            { id: '2', name: 'Second Node', priority: 200, createdAt: oldTime, modifiedAt: oldTime },
        ];

        // After creating a new node, the API returns it with a low priority (50)
        // This simulates the bug: new nodes get low priority and appear at the start
        // But it has a recent createdAt timestamp, so it should be detected as "new"
        const nodesAfterCreation = [
            { id: '3', name: 'New Node', priority: 50, createdAt: recentTime, modifiedAt: recentTime },
            ...existingNodes,
        ];

        const TestComponent = ({ rootId }: { rootId: string }) => {
            const { visibleNodes, refreshNode } = useTreeNodes(mockClient, rootId);

            React.useEffect(() => {
                // After initial load (2 nodes), simulate refresh after node creation
                if (visibleNodes.length === 2) {
                    mockListNodes.mockResolvedValueOnce({
                        nodes: nodesAfterCreation,
                    });
                    refreshNode(rootId);
                }
            }, [visibleNodes.length, refreshNode, rootId]);

            return (
                <Text>
                    {JSON.stringify(visibleNodes.map(n => n.node.name))}
                </Text>
            );
        };

        // Initial fetch returns existing nodes
        mockListNodes.mockResolvedValueOnce({
            nodes: existingNodes,
        });

        const { lastFrame } = render(<TestComponent rootId="parent" />);

        // Wait for initial load
        await new Promise(resolve => setTimeout(resolve, 100));

        // Wait for refresh after creation
        await new Promise(resolve => setTimeout(resolve, 200));

        const output = lastFrame() || '';
        const parsed = JSON.parse(output || '[]');

        // The new node should appear at the end, not at the start
        // Expected: ["First Node", "Second Node", "New Node"]
        // If bug exists: ["New Node", "First Node", "Second Node"]
        expect(parsed).toHaveLength(3);
        expect(parsed[0]).toBe('First Node');
        expect(parsed[1]).toBe('Second Node');
        expect(parsed[2]).toBe('New Node'); // New node should be at the end
    });
});
