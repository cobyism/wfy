import React from 'react';
import { render } from 'ink-testing-library';
import { describe, it, expect, vi } from 'vitest';
import { NodeList } from '../src/components/NodeList';
import { WorkflowyClient } from '../src/api/client';
import * as useTreeNodesHook from '../src/hooks/useTreeNodes';

// Mock the useTreeNodes hook
vi.mock('../src/hooks/useTreeNodes', () => ({
    useTreeNodes: vi.fn(),
}));

describe('NodeItem Expandability Indicators', () => {
    const mockClient = {} as WorkflowyClient;
    const mockOnNavigate = vi.fn();
    const mockOnNavigateUp = vi.fn();
    const mockRefreshNode = vi.fn();
    const mockToggleExpand = vi.fn();

    it('should show bullet indicator for nodes without children', () => {
        (useTreeNodesHook.useTreeNodes as any).mockReturnValue({
            visibleNodes: [
                {
                    node: { id: '1', name: 'Leaf Node', completedAt: null },
                    parentId: 'home',
                    depth: 0,
                    isExpanded: false,
                    hasChildren: false,
                    isLoading: false,
                },
            ],
            loading: false,
            error: null,
            refreshNode: mockRefreshNode,
            toggleExpand: mockToggleExpand,
            expandedIds: new Set(),
        });

        const { lastFrame } = render(
            <NodeList
                client={mockClient}
                parentId="home"
                onNavigate={mockOnNavigate}
                onNavigateUp={mockOnNavigateUp}
                availableHeight={20}
            />
        );

        const output = lastFrame();
        // Should contain bullet indicator for leaf nodes
        expect(output).toContain(' • ');
        // Should NOT contain expandable indicators
        expect(output).not.toContain('[+]');
        expect(output).not.toContain('[-]');
    });

    it('should show collapsed indicator [+] for nodes with children that are not expanded', () => {
        (useTreeNodesHook.useTreeNodes as any).mockReturnValue({
            visibleNodes: [
                {
                    node: { id: '1', name: 'Parent Node', completedAt: null },
                    parentId: 'home',
                    depth: 0,
                    isExpanded: false,
                    hasChildren: true,
                    isLoading: false,
                },
            ],
            loading: false,
            error: null,
            refreshNode: mockRefreshNode,
            toggleExpand: mockToggleExpand,
            expandedIds: new Set(),
        });

        const { lastFrame } = render(
            <NodeList
                client={mockClient}
                parentId="home"
                onNavigate={mockOnNavigate}
                onNavigateUp={mockOnNavigateUp}
                availableHeight={20}
            />
        );

        const output = lastFrame();
        // Should contain collapsed indicator
        expect(output).toContain('[+]');
        // Should NOT contain expanded indicator or bullet
        expect(output).not.toContain('[-]');
        expect(output).not.toContain(' • ');
    });

    it('should show expanded indicator [-] for nodes with children that are expanded', () => {
        (useTreeNodesHook.useTreeNodes as any).mockReturnValue({
            visibleNodes: [
                {
                    node: { id: '1', name: 'Parent Node', completedAt: null },
                    parentId: 'home',
                    depth: 0,
                    isExpanded: true,
                    hasChildren: true,
                    isLoading: false,
                },
                {
                    node: { id: '2', name: 'Child Node', completedAt: null },
                    parentId: '1',
                    depth: 1,
                    isExpanded: false,
                    hasChildren: false,
                    isLoading: false,
                },
            ],
            loading: false,
            error: null,
            refreshNode: mockRefreshNode,
            toggleExpand: mockToggleExpand,
            expandedIds: new Set(['1']),
        });

        const { lastFrame } = render(
            <NodeList
                client={mockClient}
                parentId="home"
                onNavigate={mockOnNavigate}
                onNavigateUp={mockOnNavigateUp}
                availableHeight={20}
            />
        );

        const output = lastFrame();
        // Should contain expanded indicator for parent
        expect(output).toContain('[-]');
        // Should contain bullet for child (leaf node)
        expect(output).toContain(' • ');
        // Should NOT contain collapsed indicator
        expect(output).not.toContain('[+]');
    });

    it('should show loading indicator for nodes that are loading', () => {
        (useTreeNodesHook.useTreeNodes as any).mockReturnValue({
            visibleNodes: [
                {
                    node: { id: '1', name: 'Loading Node', completedAt: null },
                    parentId: 'home',
                    depth: 0,
                    isExpanded: false,
                    hasChildren: true,
                    isLoading: true,
                },
            ],
            loading: false,
            error: null,
            refreshNode: mockRefreshNode,
            toggleExpand: mockToggleExpand,
            expandedIds: new Set(),
        });

        const { lastFrame } = render(
            <NodeList
                client={mockClient}
                parentId="home"
                onNavigate={mockOnNavigate}
                onNavigateUp={mockOnNavigateUp}
                availableHeight={20}
            />
        );

        const output = lastFrame();
        // Should contain loading indicator
        expect(output).toContain('..');
        // Should NOT contain other indicators
        expect(output).not.toContain('[+]');
        expect(output).not.toContain('[-]');
        expect(output).not.toContain(' • ');
    });

    it('should correctly differentiate multiple nodes with different states', () => {
        (useTreeNodesHook.useTreeNodes as any).mockReturnValue({
            visibleNodes: [
                {
                    node: { id: '1', name: 'Expanded Parent', completedAt: null },
                    parentId: 'home',
                    depth: 0,
                    isExpanded: true,
                    hasChildren: true,
                    isLoading: false,
                },
                {
                    node: { id: '2', name: 'Leaf Child', completedAt: null },
                    parentId: '1',
                    depth: 1,
                    isExpanded: false,
                    hasChildren: false,
                    isLoading: false,
                },
                {
                    node: { id: '3', name: 'Collapsed Parent', completedAt: null },
                    parentId: 'home',
                    depth: 0,
                    isExpanded: false,
                    hasChildren: true,
                    isLoading: false,
                },
                {
                    node: { id: '4', name: 'Another Leaf', completedAt: null },
                    parentId: 'home',
                    depth: 0,
                    isExpanded: false,
                    hasChildren: false,
                    isLoading: false,
                },
            ],
            loading: false,
            error: null,
            refreshNode: mockRefreshNode,
            toggleExpand: mockToggleExpand,
            expandedIds: new Set(['1']),
        });

        const { lastFrame } = render(
            <NodeList
                client={mockClient}
                parentId="home"
                onNavigate={mockOnNavigate}
                onNavigateUp={mockOnNavigateUp}
                availableHeight={20}
            />
        );

        const output = lastFrame();
        // Should contain all three types of indicators
        expect(output).toContain('[-]'); // Expanded parent
        expect(output).toContain('[+]'); // Collapsed parent
        expect(output).toContain(' • '); // Leaf nodes
    });
});
