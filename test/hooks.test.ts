// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useNavigation } from '../src/hooks/useNavigation';
import { useTreeNodes } from '../src/hooks/useTreeNodes';
import { WorkflowyClient } from '../src/api/client';

// Mock WorkflowyClient
const mockListNodes = vi.fn();
vi.mock('../src/api/client', () => {
    return {
        WorkflowyClient: class {
            listNodes = mockListNodes;
        },
    };
});

describe('useNavigation', () => {
    it('should initialize with default path', () => {
        const { result } = renderHook(() => useNavigation());
        expect(result.current.currentId).toBe('None');
        expect(result.current.path).toEqual([{ id: 'None', name: 'Home' }]);
    });

    it('should navigate to a node', () => {
        const { result } = renderHook(() => useNavigation());
        act(() => {
            result.current.navigateTo('123', 'Node 1');
        });
        expect(result.current.currentId).toBe('123');
        expect(result.current.path).toHaveLength(2);
        expect(result.current.path[1]).toEqual({ id: '123', name: 'Node 1' });
    });

    it('should navigate up', () => {
        const { result } = renderHook(() => useNavigation());
        act(() => {
            result.current.navigateTo('123', 'Node 1');
        });
        act(() => {
            result.current.navigateUp();
        });
        expect(result.current.currentId).toBe('None');
        expect(result.current.path).toHaveLength(1);
        expect(result.current.lastPoppedId).toBe('123');
    });

    it('should not navigate up from root', () => {
        const { result } = renderHook(() => useNavigation());
        act(() => {
            result.current.navigateUp();
        });
        expect(result.current.currentId).toBe('None');
        expect(result.current.path).toHaveLength(1);
    });
});

describe('useTreeNodes', () => {
    let client: WorkflowyClient;

    beforeEach(() => {
        client = new WorkflowyClient('test-key');
        mockListNodes.mockReset();
    });

    it('should fetch children on mount', async () => {
        mockListNodes.mockResolvedValue({
            nodes: [{ id: '1', name: 'Node 1', priority: 1, numChildren: 0 }],
        });

        const { result } = renderHook(() => useTreeNodes(client, 'root'));

        await waitFor(() => {
            expect(result.current.loading).toBe(false);
        });

        expect(mockListNodes).toHaveBeenCalledWith('root');
        expect(result.current.visibleNodes).toHaveLength(1);
        expect(result.current.visibleNodes[0].node.id).toBe('1');
    });

    it('should toggle expand and fetch children', async () => {
        mockListNodes
            .mockResolvedValueOnce({
                nodes: [{ id: '1', name: 'Node 1', priority: 1, numChildren: 1 }],
            })
            .mockResolvedValueOnce({
                nodes: [{ id: '2', name: 'Node 2', priority: 1, numChildren: 0 }],
            });

        const { result } = renderHook(() => useTreeNodes(client, 'root'));

        await waitFor(() => {
            expect(result.current.loading).toBe(false);
        });

        act(() => {
            result.current.toggleExpand('1');
        });

        await waitFor(() => {
            expect(result.current.expandedIds.has('1')).toBe(true);
        });

        expect(mockListNodes).toHaveBeenCalledWith('1');

        // Re-render to update visibleNodes based on new state
        // In real usage, this happens automatically. Here we check the result.
        // Wait for the second fetch to complete and state to update
        await waitFor(() => {
            // We expect 2 nodes: Node 1 and Node 2 (child of Node 1)
            // But visibleNodes is derived from state during render.
            // We need to ensure the hook has re-rendered with the new data.
            // The mock resolved, so state should be updated.
            // Let's check if visibleNodes reflects the structure.
            // Node 1 is at depth 0. Node 2 is at depth 1.
            // Note: The hook implementation might need a small delay or we just wait for the length.
            expect(result.current.visibleNodes.length).toBeGreaterThan(1);
        });

        const nodes = result.current.visibleNodes;
        expect(nodes).toHaveLength(2);
        expect(nodes[0].node.id).toBe('1');
        expect(nodes[1].node.id).toBe('2');
        expect(nodes[1].depth).toBe(1);
    });
});
