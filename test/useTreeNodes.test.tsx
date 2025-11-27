import React from 'react';
import { render } from 'ink-testing-library';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Text } from 'ink';
import { useTreeNodes } from '../src/hooks/useTreeNodes';
import { WorkflowyClient } from '../src/api/client';

// Mock client
const mockListNodes = vi.fn();
const mockClient = {
  listNodes: mockListNodes,
} as unknown as WorkflowyClient;

const TestComponent = ({ rootId }: { rootId: string }) => {
  const { visibleNodes } = useTreeNodes(mockClient, rootId);
  // Output names in order
  return <Text>{JSON.stringify(visibleNodes.map((n) => n.node.name))}</Text>;
};

const TestHasChildrenComponent = ({ rootId }: { rootId: string }) => {
  const { visibleNodes } = useTreeNodes(mockClient, rootId);
  return (
    <Text>
      {JSON.stringify(
        visibleNodes.map((n) => ({
          id: n.node.id,
          hasChildren: n.hasChildren,
        }))
      )}
    </Text>
  );
};

describe('useTreeNodes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sorts nodes by priority', async () => {
    mockListNodes.mockResolvedValue({
      nodes: [
        { id: '2', name: 'Second', priority: 200 },
        { id: '1', name: 'First', priority: 100 },
        { id: '3', name: 'Third', priority: 300 },
      ],
    });

    const { lastFrame } = render(<TestComponent rootId="root" />);

    // Allow effects to run
    await new Promise((resolve) => setTimeout(resolve, 100));

    const output = lastFrame();
    // Should be sorted by priority: First (100), Second (200), Third (300)
    expect(output).toContain('["First","Second","Third"]');
  });

  it('should set hasChildren to true when numChildren > 0', async () => {
    mockListNodes.mockResolvedValue({
      nodes: [
        { id: '1', name: 'Parent Node', priority: 100, numChildren: 3 },
        { id: '2', name: 'Leaf Node', priority: 200, numChildren: 0 },
      ],
    });

    const { lastFrame } = render(<TestHasChildrenComponent rootId="root" />);

    // Allow effects to run
    await new Promise((resolve) => setTimeout(resolve, 100));

    const output = lastFrame();
    const parsed = JSON.parse(output || '[]');

    // First node has numChildren: 3, should have hasChildren: true
    expect(parsed).toHaveLength(2);
    expect(parsed[0]).toEqual({ id: '1', hasChildren: true });
    // Second node has numChildren: 0, should have hasChildren: false
    expect(parsed[1]).toEqual({ id: '2', hasChildren: false });
  });

  it('should set hasChildren to false when numChildren is 0', async () => {
    mockListNodes.mockResolvedValue({
      nodes: [{ id: '1', name: 'Leaf Node', priority: 100, numChildren: 0 }],
    });

    const { lastFrame } = render(<TestHasChildrenComponent rootId="root" />);

    await new Promise((resolve) => setTimeout(resolve, 100));

    const output = lastFrame();
    const parsed = JSON.parse(output || '[]');

    expect(parsed[0]).toEqual({ id: '1', hasChildren: false });
  });

  it('should set hasChildren to false when numChildren is undefined and node has no children', async () => {
    // Initial fetch
    mockListNodes.mockResolvedValueOnce({
      nodes: [{ id: '1', name: 'Node Without NumChildren', priority: 100 }],
    });

    // Background check returns no children
    mockListNodes.mockResolvedValueOnce({
      nodes: [],
    });

    const { lastFrame } = render(<TestHasChildrenComponent rootId="root" />);

    // Wait for initial fetch and background check
    await new Promise((resolve) => setTimeout(resolve, 300));

    const output = lastFrame();
    const parsed = JSON.parse(output || '[]');

    // After background check, should have hasChildren: false (no children found)
    expect(parsed[0]).toEqual({ id: '1', hasChildren: false });
  });

  it('should determine hasChildren from cached children when available', async () => {
    // First call returns parent nodes
    mockListNodes.mockResolvedValueOnce({
      nodes: [{ id: '1', name: 'Parent', priority: 100, numChildren: 2 }],
    });

    const TestExpandComponent = ({ rootId }: { rootId: string }) => {
      const { visibleNodes, toggleExpand } = useTreeNodes(mockClient, rootId);

      React.useEffect(() => {
        const firstNode = visibleNodes[0];
        if (firstNode && !firstNode.isExpanded) {
          // Mock the children fetch
          mockListNodes.mockResolvedValueOnce({
            nodes: [
              { id: '2', name: 'Child 1', priority: 100 },
              { id: '3', name: 'Child 2', priority: 200 },
            ],
          });
          toggleExpand(firstNode.node.id);
        }
      }, [visibleNodes.length, toggleExpand]);

      return (
        <Text>
          {JSON.stringify(
            visibleNodes.map((n) => ({
              id: n.node.id,
              hasChildren: n.hasChildren,
            }))
          )}
        </Text>
      );
    };

    const { lastFrame } = render(<TestExpandComponent rootId="root" />);

    // Allow effects to run
    await new Promise((resolve) => setTimeout(resolve, 200));

    const output = lastFrame();
    const parsed = JSON.parse(output || '[]');

    // Parent should have hasChildren: true (from cached children)
    expect(parsed.find((n: any) => n.id === '1')).toEqual({
      id: '1',
      hasChildren: true,
    });
  });

  it('should proactively check for children when numChildren is undefined', async () => {
    // Initial fetch returns nodes without numChildren
    mockListNodes.mockResolvedValueOnce({
      nodes: [
        { id: '1', name: 'Unknown Node', priority: 100 }, // No numChildren
      ],
    });

    // When checkNode is called for this node, it should fetch children
    mockListNodes.mockResolvedValueOnce({
      nodes: [{ id: '2', name: 'Child 1', priority: 100 }],
    });

    const TestCheckComponent = ({ rootId }: { rootId: string }) => {
      const { visibleNodes, checkNode } = useTreeNodes(mockClient, rootId);

      React.useEffect(() => {
        const firstNode = visibleNodes[0];
        if (firstNode && firstNode.node.numChildren === undefined) {
          // Should trigger a background check
          checkNode(firstNode.node.id);
        }
      }, [visibleNodes.length, checkNode]);

      return (
        <Text>
          {JSON.stringify(
            visibleNodes.map((n) => ({
              id: n.node.id,
              hasChildren: n.hasChildren,
            }))
          )}
        </Text>
      );
    };

    const { lastFrame } = render(<TestCheckComponent rootId="root" />);

    // Allow effects to run and background check to complete
    await new Promise((resolve) => setTimeout(resolve, 300));

    const output = lastFrame();
    const parsed = JSON.parse(output || '[]');

    // After background check, should have hasChildren: true
    expect(parsed[0]).toEqual({ id: '1', hasChildren: true });
  });

  it('should automatically check for children when nodes lack numChildren property', async () => {
    // Initial fetch returns nodes without numChildren
    mockListNodes.mockResolvedValueOnce({
      nodes: [
        { id: '1', name: 'Node A', priority: 100 }, // No numChildren - has children
        { id: '2', name: 'Node B', priority: 200 }, // No numChildren - no children
      ],
    });

    // Background checks for each node
    mockListNodes.mockResolvedValueOnce({
      nodes: [{ id: '3', name: 'Child of A', priority: 100 }],
    });

    mockListNodes.mockResolvedValueOnce({
      nodes: [], // Node B has no children
    });

    const { lastFrame } = render(<TestHasChildrenComponent rootId="root" />);

    // Allow initial fetch and background checks to complete
    await new Promise((resolve) => setTimeout(resolve, 400));

    const output = lastFrame();
    const parsed = JSON.parse(output || '[]');

    // Node A should have hasChildren: true (has 1 child)
    expect(parsed[0]).toEqual({ id: '1', hasChildren: true });
    // Node B should have hasChildren: false (has 0 children)
    expect(parsed[1]).toEqual({ id: '2', hasChildren: false });
  });

  it('should not make excessive API calls when checking nodes with undefined numChildren', async () => {
    // Create many nodes without numChildren to simulate the problematic scenario
    const manyNodes = Array.from({ length: 10 }, (_, i) => ({
      id: `node-${i}`,
      name: `Node ${i}`,
      priority: i * 100,
      createdAt: Date.now(),
      modifiedAt: Date.now(),
      completedAt: null,
      note: null,
      data: {},
      // numChildren is undefined - will trigger background checks
    }));

    // Initial fetch returns many nodes
    mockListNodes.mockResolvedValueOnce({
      nodes: manyNodes,
    });

    // Each node should be checked exactly once
    // Mock responses for background checks (all have no children for simplicity)
    for (let i = 0; i < 10; i++) {
      mockListNodes.mockResolvedValueOnce({
        nodes: [], // No children
      });
    }

    const { lastFrame } = render(<TestHasChildrenComponent rootId="root" />);

    // Wait for initial fetch and all background checks to complete
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Verify that listNodes was called exactly 11 times:
    // 1 initial fetch + 10 background checks (one per node)
    expect(mockListNodes).toHaveBeenCalledTimes(11);

    // Verify no additional calls were made after a short delay
    const callCountAfterFirstWait = mockListNodes.mock.calls.length;
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(mockListNodes).toHaveBeenCalledTimes(callCountAfterFirstWait);
  });

  it('should not make excessive API calls when expanding nodes with many children', async () => {
    // Root node with many children that don't have numChildren
    const rootChildren = Array.from({ length: 20 }, (_, i) => ({
      id: `child-${i}`,
      name: `Child ${i}`,
      priority: i * 100,
      createdAt: Date.now(),
      modifiedAt: Date.now(),
      completedAt: null,
      note: null,
      data: {},
      // numChildren is undefined - will trigger background checks
    }));

    // Initial fetch returns root children
    mockListNodes.mockResolvedValueOnce({
      nodes: rootChildren,
    });

    // Mock background checks for all children (all have no children)
    for (let i = 0; i < 20; i++) {
      mockListNodes.mockResolvedValueOnce({
        nodes: [],
      });
    }

    const TestExpandManyComponent = ({ rootId }: { rootId: string }) => {
      const { visibleNodes, toggleExpand } = useTreeNodes(mockClient, rootId);
      const [expanded, setExpanded] = React.useState(false);

      React.useEffect(() => {
        // Expand the first node after initial render
        if (!expanded && visibleNodes.length > 0) {
          setExpanded(true);
          const firstNode = visibleNodes[0];
          if (firstNode && firstNode.hasChildren && !firstNode.isExpanded) {
            // Mock children fetch for expanded node
            mockListNodes.mockResolvedValueOnce({
              nodes: [],
            });
            toggleExpand(firstNode.node.id);
          }
        }
      }, [visibleNodes.length, expanded, toggleExpand]);

      return <Text>{visibleNodes.length}</Text>;
    };

    const { lastFrame } = render(<TestExpandManyComponent rootId="root" />);

    // Wait for initial fetch, all background checks, and expansion
    await new Promise((resolve) => setTimeout(resolve, 600));

    // Should be called: 1 initial + 20 background checks + 1 expansion = 22
    // But if there's a loop, it will be called many more times
    const callCount = mockListNodes.mock.calls.length;
    expect(callCount).toBeLessThanOrEqual(25); // Allow some margin, but not excessive

    // Wait a bit more to ensure no additional calls
    await new Promise((resolve) => setTimeout(resolve, 300));
    const finalCallCount = mockListNodes.mock.calls.length;
    expect(finalCallCount).toBe(callCount); // No additional calls
  });
});
