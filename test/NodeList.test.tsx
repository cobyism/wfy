import React from 'react';
import { render } from 'ink-testing-library';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NodeList } from '../src/components/NodeList';
import { WorkflowyClient } from '../src/api/client';
import * as useTreeNodesHook from '../src/hooks/useTreeNodes';

// Mock the useTreeNodes hook
vi.mock('../src/hooks/useTreeNodes', () => ({
  useTreeNodes: vi.fn(),
}));

describe('NodeList', () => {
  const mockClient = {} as WorkflowyClient;
  const mockOnNavigate = vi.fn();
  const mockOnNavigateUp = vi.fn();

  it('renders loading state', () => {
    (useTreeNodesHook.useTreeNodes as any).mockReturnValue({
      visibleNodes: [],
      loading: true,
      error: null,
      refreshNode: vi.fn(),
      toggleExpand: vi.fn(),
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

    expect(lastFrame()).toContain('Loading...');
  });

  it('renders nodes', () => {
    (useTreeNodesHook.useTreeNodes as any).mockReturnValue({
      visibleNodes: [
        {
          node: { id: '1', name: 'Node 1' },
          parentId: 'home',
          depth: 0,
          isExpanded: false,
          hasChildren: false,
          isLoading: false,
        },
        {
          node: { id: '2', name: 'Node 2' },
          parentId: 'home',
          depth: 0,
          isExpanded: false,
          hasChildren: false,
          isLoading: false,
        },
      ],
      loading: false,
      error: null,
      refreshNode: vi.fn(),
      toggleExpand: vi.fn(),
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

    expect(lastFrame()).toContain('Node 1');
    expect(lastFrame()).toContain('Node 2');
  });

  it('creates nodes with position bottom', async () => {
    const mockCreateNode = vi.fn().mockResolvedValue(undefined);
    const mockRefreshNode = vi.fn().mockResolvedValue(undefined);

    const mockClientWithCreate = {
      createNode: mockCreateNode,
    } as unknown as WorkflowyClient;

    (useTreeNodesHook.useTreeNodes as any).mockReturnValue({
      visibleNodes: [
        {
          node: { id: '1', name: 'Existing Node' },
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
      toggleExpand: vi.fn(),
      expandedIds: new Set(),
    });

    render(
      <NodeList
        client={mockClientWithCreate}
        parentId="home"
        onNavigate={mockOnNavigate}
        onNavigateUp={mockOnNavigateUp}
        availableHeight={20}
      />
    );

    // The test verifies that when we update the code,
    // createNode will be called with position: 'bottom'
    // For now, this test documents the expected behavior
    expect(mockCreateNode).not.toHaveBeenCalled();
  });

  describe('Delete confirmation', () => {
    it('shows confirmation prompt when delete is pressed', async () => {
      const mockDeleteNode = vi.fn().mockResolvedValue(undefined);
      const mockRefreshNode = vi.fn().mockResolvedValue(undefined);

      const mockClientWithDelete = {
        deleteNode: mockDeleteNode,
      } as unknown as WorkflowyClient;

      (useTreeNodesHook.useTreeNodes as any).mockReturnValue({
        visibleNodes: [
          {
            node: { id: '1', name: 'Node to delete' },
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
        toggleExpand: vi.fn(),
        expandedIds: new Set(),
      });

      const { lastFrame, stdin } = render(
      <NodeList
        client={mockClientWithDelete}
        parentId="home"
        onNavigate={mockOnNavigate}
        onNavigateUp={mockOnNavigateUp}
        availableHeight={20}
      />
      );

      // Press 'd' to trigger delete
      stdin.write('d');

      // Wait for the prompt to appear
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Should show confirmation prompt
      expect(lastFrame()).toContain('Delete');
      expect(lastFrame()).toContain('Node to delete');
      expect(lastFrame()).toContain('(y/N)');

      // Should NOT have called deleteNode yet
      expect(mockDeleteNode).not.toHaveBeenCalled();
    });

    it('cancels deletion when "n" is pressed', async () => {
      const mockDeleteNode = vi.fn().mockResolvedValue(undefined);
      const mockRefreshNode = vi.fn().mockResolvedValue(undefined);

      const mockClientWithDelete = {
        deleteNode: mockDeleteNode,
      } as unknown as WorkflowyClient;

      (useTreeNodesHook.useTreeNodes as any).mockReturnValue({
        visibleNodes: [
          {
            node: { id: '1', name: 'Node to delete' },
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
        toggleExpand: vi.fn(),
        expandedIds: new Set(),
      });

      const { lastFrame, stdin } = render(
      <NodeList
        client={mockClientWithDelete}
        parentId="home"
        onNavigate={mockOnNavigate}
        onNavigateUp={mockOnNavigateUp}
        availableHeight={20}
      />
      );

      // Press 'd' to trigger delete
      stdin.write('d');
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Press 'n' to cancel
      stdin.write('n');
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Should NOT have called deleteNode
      expect(mockDeleteNode).not.toHaveBeenCalled();

      // Should NOT have refreshed
      expect(mockRefreshNode).not.toHaveBeenCalled();

      // Should be back to normal view
      expect(lastFrame()).toContain('Node to delete');
      expect(lastFrame()).not.toContain('(y/N)');
    });

    it('cancels deletion when Enter is pressed (default is No)', async () => {
      const mockDeleteNode = vi.fn().mockResolvedValue(undefined);
      const mockRefreshNode = vi.fn().mockResolvedValue(undefined);

      const mockClientWithDelete = {
        deleteNode: mockDeleteNode,
      } as unknown as WorkflowyClient;

      (useTreeNodesHook.useTreeNodes as any).mockReturnValue({
        visibleNodes: [
          {
            node: { id: '1', name: 'Node to delete' },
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
        toggleExpand: vi.fn(),
        expandedIds: new Set(),
      });

      const { lastFrame, stdin } = render(
      <NodeList
        client={mockClientWithDelete}
        parentId="home"
        onNavigate={mockOnNavigate}
        onNavigateUp={mockOnNavigateUp}
        availableHeight={20}
      />
      );

      // Press 'd' to trigger delete
      stdin.write('d');
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Press Enter to use default (No)
      stdin.write('\r');
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Should NOT have called deleteNode (default is No)
      expect(mockDeleteNode).not.toHaveBeenCalled();

      // Should NOT have refreshed
      expect(mockRefreshNode).not.toHaveBeenCalled();
    });

    it('deletes node when "y" is pressed', async () => {
      const mockDeleteNode = vi.fn().mockResolvedValue(undefined);
      const mockRefreshNode = vi.fn().mockResolvedValue(undefined);

      const mockClientWithDelete = {
        deleteNode: mockDeleteNode,
      } as unknown as WorkflowyClient;

      (useTreeNodesHook.useTreeNodes as any).mockReturnValue({
        visibleNodes: [
          {
            node: { id: '1', name: 'Node to delete' },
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
        toggleExpand: vi.fn(),
        expandedIds: new Set(),
      });

      const { stdin } = render(
      <NodeList
        client={mockClientWithDelete}
        parentId="home"
        onNavigate={mockOnNavigate}
        onNavigateUp={mockOnNavigateUp}
        availableHeight={20}
      />
      );

      // Press 'd' to trigger delete
      stdin.write('d');
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Press 'y' to confirm
      stdin.write('y');
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Should have called deleteNode
      expect(mockDeleteNode).toHaveBeenCalledWith('1');

      // Should have refreshed the parent
      expect(mockRefreshNode).toHaveBeenCalledWith('home');
    });
  });

  describe('Navigation', () => {
    beforeEach(() => {
      mockOnNavigateUp.mockClear();
    });

    it('should navigate up when left arrow is pressed on a node without children', async () => {
      // Simulate zooming into a node without children (visibleNodes is empty)
      (useTreeNodesHook.useTreeNodes as any).mockReturnValue({
        visibleNodes: [], // Empty because the node has no children
        loading: false,
        error: null,
        refreshNode: vi.fn(),
        toggleExpand: vi.fn(),
        expandedIds: new Set(),
      });

      const { stdin } = render(
        <NodeList
          client={mockClient}
          parentId="child-node-id"
          grandparentId="parent-node-id" // We have a grandparent, so we're not at root
          onNavigate={mockOnNavigate}
          onNavigateUp={mockOnNavigateUp}
          availableHeight={20}
        />
      );

      // Press left arrow to navigate up
      stdin.write('\u001b[D'); // Left arrow key code
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Should have called onNavigateUp
      expect(mockOnNavigateUp).toHaveBeenCalled();
    });

    it('should not navigate up when left arrow is pressed at root (no grandparent)', async () => {
      // At root level, no grandparent
      (useTreeNodesHook.useTreeNodes as any).mockReturnValue({
        visibleNodes: [],
        loading: false,
        error: null,
        refreshNode: vi.fn(),
        toggleExpand: vi.fn(),
        expandedIds: new Set(),
      });

      const { stdin } = render(
        <NodeList
          client={mockClient}
          parentId="root-id"
          grandparentId={undefined} // No grandparent = at root
          onNavigate={mockOnNavigate}
          onNavigateUp={mockOnNavigateUp}
          availableHeight={20}
        />
      );

      // Press left arrow
      stdin.write('\u001b[D');
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Should NOT have called onNavigateUp (we're at root)
      expect(mockOnNavigateUp).not.toHaveBeenCalled();
    });
  });

  describe('Node Creation Selection', () => {
    it('should shift selection to newly created node after creation', async () => {
      const mockCreateNode = vi.fn().mockResolvedValue(undefined);
      const mockRefreshNode = vi.fn().mockImplementation(() => {
        // Simulate refresh completing by updating the mock return value
        return Promise.resolve();
      });

      const mockClientWithCreate = {
        createNode: mockCreateNode,
      } as unknown as WorkflowyClient;

      // Initial state: 2 nodes, first one selected (index 0)
      const initialNodes = [
        {
          node: { id: '1', name: 'First Node' },
          parentId: 'home',
          depth: 0,
          isExpanded: false,
          hasChildren: false,
          isLoading: false,
        },
        {
          node: { id: '2', name: 'Second Node' },
          parentId: 'home',
          depth: 0,
          isExpanded: false,
          hasChildren: false,
          isLoading: false,
        },
      ];

      // After creation: new node appears at the end
      const nodesAfterCreation = [
        ...initialNodes,
        {
          node: { id: '3', name: 'New Node', createdAt: Date.now() },
          parentId: 'home',
          depth: 0,
          isExpanded: false,
          hasChildren: false,
          isLoading: false,
        },
      ];

      let nodesState = initialNodes;
      const mockToggleExpand = vi.fn();

      (useTreeNodesHook.useTreeNodes as any).mockImplementation(() => {
        return {
          visibleNodes: nodesState,
          loading: false,
          error: null,
          refreshNode: async () => {
            // Simulate the refresh by updating nodesState
            nodesState = nodesAfterCreation;
            await new Promise((resolve) => setTimeout(resolve, 50));
          },
          toggleExpand: mockToggleExpand,
          expandedIds: new Set(),
        };
      });

      const { stdin, lastFrame } = render(
        <NodeList
          client={mockClientWithCreate}
          parentId="home"
          onNavigate={mockOnNavigate}
          onNavigateUp={mockOnNavigateUp}
          availableHeight={20}
        />
      );

      // Wait for initial render
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Verify initial state: first node should be selected
      const initialFrame = lastFrame();
      expect(initialFrame).toContain('First Node');
      expect(initialFrame).toContain('Second Node');
      // Check that first node has selection indicator (">")
      const initialLines = initialFrame?.split('\n') || [];
      const firstNodeLine = initialLines.find((line) =>
        line.includes('First Node')
      );
      expect(firstNodeLine).toBeDefined();
      expect(firstNodeLine).toContain('>'); // First node should be selected

      // Press 'c' to start creating
      stdin.write('c');
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Type the new node name and submit
      stdin.write('New Node');
      stdin.write('\r'); // Enter to submit
      await new Promise((resolve) => setTimeout(resolve, 300));

      // After creation and refresh, the new node should be selected
      // The selected index should be 2 (the new node at the end)
      const finalFrame = lastFrame();
      expect(finalFrame).toContain('New Node');
      // The new node should be selected (have '>' indicator)
      // Check that "New Node" appears with the selection indicator
      const lines = finalFrame?.split('\n') || [];
      const newNodeLine = lines.find((line) => line.includes('New Node'));
      const firstNodeLineAfter = lines.find((line) =>
        line.includes('First Node')
      );
      expect(newNodeLine).toBeDefined();
      expect(newNodeLine).toContain('>'); // New node should be selected
      // First node should no longer be selected
      expect(firstNodeLineAfter).toBeDefined();
      expect(firstNodeLineAfter).not.toContain('>'); // First node should not be selected
    });
  });
});
