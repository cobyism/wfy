import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';
import { WorkflowyClient } from '../api/client';
import { useTreeNodes } from '../hooks/useTreeNodes';
import type { TreeNode } from '../hooks/useTreeNodes';
import type { WorkflowyNode } from '../types/workflowy';

interface NodeListProps {
  client: WorkflowyClient;
  parentId: string;
  grandparentId?: string;
  onNavigate: (id: string, name: string) => void;
  onNavigateUp: () => void;
  initialSelectedId?: string;
  availableHeight: number;
}

// NodeList padding is 1 top + 1 bottom = 2 lines
// Scroll indicator can take 1 line (when there are many nodes)
// So we reserve 2-3 lines depending on whether scroll indicator is shown
const PADDING_HEIGHT = 2;
const SCROLL_INDICATOR_HEIGHT = 1;

export const NodeList = ({
  client,
  parentId,
  grandparentId,
  onNavigate,
  onNavigateUp,
  initialSelectedId,
  availableHeight,
}: NodeListProps) => {
  const { visibleNodes, loading, error, refreshNode, toggleExpand } =
    useTreeNodes(client, parentId);

  // Calculate viewport height: available height minus padding and scroll indicator
  // In Ink, padding is included in the Box height, so we need to account for it
  // We always reserve space for scroll indicator to avoid layout shifts
  const viewportHeight = useMemo(() => {
    // availableHeight is the total height of the NodeList Box
    // Padding (1 top + 1 bottom = 2) is included in that height
    // Scroll indicator takes 1 line
    const reserved = PADDING_HEIGHT + SCROLL_INDICATOR_HEIGHT;
    return Math.max(1, availableHeight - reserved);
  }, [availableHeight]);

  // Check if scroll indicator should be shown
  const showScrollIndicator = visibleNodes.length > viewportHeight;

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [scrollTop, setScrollTop] = useState(0);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [newItemName, setNewItemName] = useState('');

  const [expandedTextIds, setExpandedTextIds] = useState<Set<string>>(
    new Set()
  );
  const [deletingNodeId, setDeletingNodeId] = useState<string | null>(null);
  const justCreatedNodeRef = useRef(false);

  // Handle initial selection
  useEffect(() => {
    if (initialSelectedId && visibleNodes.length > 0) {
      const index = visibleNodes.findIndex(
        (n) => n.node.id === initialSelectedId
      );
      if (index !== -1) {
        setSelectedIndex(index);
        // Adjust scroll to center or ensure visible
        if (index >= viewportHeight) {
          setScrollTop(Math.max(0, index - Math.floor(viewportHeight / 2)));
        }
      }
    } else if (
      visibleNodes.length > 0 &&
      selectedIndex >= visibleNodes.length
    ) {
      setSelectedIndex(visibleNodes.length - 1);
    }
  }, [visibleNodes.length, initialSelectedId, viewportHeight]);

  // Shift selection to newly created node after creation
  useEffect(() => {
    if (justCreatedNodeRef.current && visibleNodes.length > 0) {
      // New node appears at the end due to sorting logic
      setSelectedIndex(visibleNodes.length - 1);
      justCreatedNodeRef.current = false;
    }
  }, [visibleNodes.length]);
  // Note: We depend on length to trigger when nodes load.
  // We might reset selectedIndex if we switch parents, handled by parentId change causing visibleNodes to reset.

  // Scroll logic: Ensure selectedIndex is visible
  useEffect(() => {
    if (selectedIndex < scrollTop) {
      setScrollTop(selectedIndex);
    } else if (selectedIndex >= scrollTop + viewportHeight) {
      setScrollTop(selectedIndex - viewportHeight + 1);
    }
  }, [selectedIndex, scrollTop, viewportHeight]);

  useInput(async (input, key) => {
    if (loading || editingId || isCreating) return;

    // Handle confirmation prompt input
    if (deletingNodeId) {
      if (input === 'y' || input === 'Y') {
        const item = visibleNodes.find((n) => n.node.id === deletingNodeId);
        if (item) {
          await client.deleteNode(item.node.id);
          await refreshNode(item.parentId);
        }
        setDeletingNodeId(null);
      } else if (input === 'n' || input === 'N' || key.return) {
        // Cancel deletion (default is No)
        setDeletingNodeId(null);
      }
      // Ignore other inputs while in confirmation mode
      return;
    }

    if (key.upArrow) {
      setSelectedIndex(Math.max(0, selectedIndex - 1));
    }

    if (key.downArrow) {
      setSelectedIndex(Math.min(visibleNodes.length - 1, selectedIndex + 1));
    }

    if (key.rightArrow) {
      const item = visibleNodes[selectedIndex];
      if (item) {
        if (item.hasChildren && !item.isExpanded) {
          toggleExpand(item.node.id);
        } else {
          // Zoom in
          onNavigate(item.node.id, item.node.name);
        }
      }
    }

    if (key.leftArrow) {
      // Don't navigate up if we're at root (no grandparent)
      if (grandparentId === undefined) {
        return;
      }

      const item = visibleNodes[selectedIndex];
      if (item) {
        if (item.isExpanded) {
          toggleExpand(item.node.id);
        } else {
          onNavigateUp();
        }
      } else if (visibleNodes.length === 0) {
        // If we're viewing a node with no children and we're not at root, navigate up
        onNavigateUp();
      }
    }

    if (key.return) {
      const item = visibleNodes[selectedIndex];
      if (item) {
        onNavigate(item.node.id, item.node.name);
      }
    }

    if (input === 't') {
      const item = visibleNodes[selectedIndex];
      if (item) {
        setExpandedTextIds((prev) => {
          const next = new Set(prev);
          if (next.has(item.node.id)) next.delete(item.node.id);
          else next.add(item.node.id);
          return next;
        });
      }
    }

    if (input === 'c') {
      setIsCreating(true);
      setNewItemName('');
    }

    if (input === 'd' || key.delete || key.backspace) {
      const item = visibleNodes[selectedIndex];
      if (item) {
        // Show confirmation prompt instead of deleting immediately
        setDeletingNodeId(item.node.id);
      }
    }

    if (input === ' ' && !isCreating) {
      const item = visibleNodes[selectedIndex];
      if (item) {
        if (item.node.completedAt) {
          await client.uncompleteNode(item.node.id);
        } else {
          await client.completeNode(item.node.id);
        }
        await refreshNode(item.parentId);
      }
    }

    // Indent (Tab)
    if (key.tab && !key.shift) {
      const item = visibleNodes[selectedIndex];
      if (item) {
        // Find previous sibling
        let prevSibling: TreeNode | undefined;
        for (let i = selectedIndex - 1; i >= 0; i--) {
          const n = visibleNodes[i];
          if (!n) continue;
          if (n.depth === item.depth) {
            prevSibling = n;
            break;
          }
          if (n.depth < item.depth) break; // Reached parent
        }

        if (prevSibling) {
          await client.moveNode(item.node.id, {
            parent_id: prevSibling.node.id,
          });
          // Refresh both old parent and new parent
          await refreshNode(item.parentId);
          await refreshNode(prevSibling.node.id);
          // Also expand the new parent so we can see the node?
          // If prevSibling was not expanded, we won't see the node anymore.
          // We should probably toggleExpand(prevSibling.node.id) if not expanded.
          if (!prevSibling.isExpanded) {
            toggleExpand(prevSibling.node.id);
          }
        }
      }
    }

    // Outdent (Shift+Tab)
    if (key.tab && key.shift) {
      const item = visibleNodes[selectedIndex];
      if (item) {
        if (item.depth === 0) {
          if (grandparentId) {
            await client.moveNode(item.node.id, { parent_id: grandparentId });
            await refreshNode(parentId); // Refresh current view root
            // We can't refresh grandparent easily as it's not in view, but that's fine.
            // The node will disappear from view.
          }
        } else {
          // Find parent
          let parent: TreeNode | undefined;
          for (let i = selectedIndex - 1; i >= 0; i--) {
            const n = visibleNodes[i];
            if (!n) continue;
            if (n.depth === item.depth - 1) {
              parent = n;
              break;
            }
          }

          if (parent) {
            await client.moveNode(item.node.id, { parent_id: parent.parentId });
            await refreshNode(parent.node.id); // Old parent
            await refreshNode(parent.parentId); // New parent
          }
        }
      }
    }
  });

  const handleSaveEdit = async (
    id: string,
    newName: string,
    itemParentId: string
  ) => {
    await client.updateNode(id, { name: newName });
    setEditingId(null);
    await refreshNode(itemParentId);
  };

  const handleCreate = async (name: string) => {
    // Create under current view root (parentId)
    // Or should we create under the selected node's parent?
    // Standard behavior: create as sibling of selected node?
    // Workflowy: Enter creates sibling.
    // 'c' is explicit create. Let's assume create as child of current view root for now, or sibling of selected?
    // Let's do sibling of selected if possible, else child of root.
    const item = visibleNodes[selectedIndex];
    const targetParentId = item ? item.parentId : parentId;

    // Mark that we're creating a node so selection can shift after refresh
    justCreatedNodeRef.current = true;

    await client.createNode({
      parent_id: targetParentId,
      name,
      position: 'bottom',
    });
    setIsCreating(false);
    setNewItemName('');
    await refreshNode(targetParentId);
  };

  if (loading && visibleNodes.length === 0) {
    return <Text>Loading...</Text>;
  }

  if (error) {
    return <Text color="red">Error: {error}</Text>;
  }

  const visibleSlice = visibleNodes.slice(
    scrollTop,
    scrollTop + viewportHeight
  );

  return (
    <Box flexDirection="column" height={availableHeight} padding={1}>
      {visibleSlice.map((item, index) => {
        const realIndex = scrollTop + index;
        return (
          <NodeItem
            key={item.node.id}
            item={item}
            isSelected={realIndex === selectedIndex}
            isEditing={editingId === item.node.id}
            isTextExpanded={expandedTextIds.has(item.node.id)}
            onSave={(name) => handleSaveEdit(item.node.id, name, item.parentId)}
            onCancel={() => setEditingId(null)}
          />
        );
      })}
      {isCreating && (
        <Box marginLeft={(visibleNodes[selectedIndex]?.depth ?? 0) * 2}>
          <Text color="green">+ </Text>
          <TextInput
            value={newItemName}
            onChange={setNewItemName}
            onSubmit={handleCreate}
          />
        </Box>
      )}
      {deletingNodeId &&
        (() => {
          const nodeToDelete = visibleNodes.find(
            (n) => n.node.id === deletingNodeId
          );
          return (
            <Box marginTop={1}>
              <Text color="red">
                Delete "{nodeToDelete?.node.name || 'Untitled'}"? (y/N)
              </Text>
            </Box>
          );
        })()}
      {visibleNodes.length === 0 && !isCreating && !deletingNodeId && (
        <Text color="gray">No nodes found. Press 'c' to create one.</Text>
      )}

      {/* Scroll Indicators */}
      {showScrollIndicator && (
        <Box marginTop={1}>
          <Text color="gray">
            {scrollTop > 0 ? '↑ ' : '  '}
            Showing {scrollTop + 1}-
            {Math.min(scrollTop + viewportHeight, visibleNodes.length)} of{' '}
            {visibleNodes.length}
            {scrollTop + viewportHeight < visibleNodes.length ? ' ↓' : '  '}
          </Text>
        </Box>
      )}
    </Box>
  );
};

const NodeItem = ({
  item,
  isSelected,
  isEditing,
  isTextExpanded,
  onSave,
  onCancel,
}: {
  item: TreeNode;
  isSelected: boolean;
  isEditing: boolean;
  isTextExpanded: boolean;
  onSave: (name: string) => void;
  onCancel: () => void;
}) => {
  const [name, setName] = useState(item.node.name);

  // Update local state if prop changes (e.g. refresh)
  useEffect(() => {
    setName(item.node.name);
  }, [item.node.name]);

  if (isEditing) {
    return (
      <Box marginLeft={item.depth * 2}>
        <Text color="blue">{'> '}</Text>
        <TextInput value={name} onChange={setName} onSubmit={onSave} />
      </Box>
    );
  }

  const { node, isExpanded, hasChildren, isLoading } = item;

  // Indicators
  let prefix = '  ';
  if (isLoading) prefix = '..';
  else if (hasChildren) prefix = isExpanded ? '[-]' : '[+]';
  else prefix = ' • '; // Leaf

  // Truncation
  let displayName = node.name || '(Untitled)';
  if (!isTextExpanded && displayName.length > 50) {
    displayName = displayName.substring(0, 47) + '...';
  }

  return (
    <Box marginLeft={item.depth * 2}>
      <Text color={isSelected ? 'blue' : 'gray'}>
        {isSelected ? '> ' : '  '}
      </Text>
      <Text color={hasChildren ? 'yellow' : 'white'}>{prefix}</Text>
      <Text
        color={isSelected ? 'blue' : undefined}
        strikethrough={!!node.completedAt}
      >
        {' ' + displayName}
      </Text>
    </Box>
  );
};
