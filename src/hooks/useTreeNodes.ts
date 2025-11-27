import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { WorkflowyClient } from '../api/client';
import type { WorkflowyNode } from '../types/workflowy';

export interface TreeNode {
    node: WorkflowyNode;
    parentId: string;
    depth: number;
    isExpanded: boolean;
    hasChildren: boolean;
    isLoading: boolean;
}

// Helper function to sort nodes so newly created nodes appear at the end
const sortNodesWithNewAtEnd = (nodes: WorkflowyNode[]): WorkflowyNode[] => {
    if (nodes.length === 0) {
        return nodes;
    }

    const now = Date.now();
    const RECENT_THRESHOLD_MS = 10000; // 10 seconds - nodes created in last 10s are considered "new"

    // Find max priority among non-recent nodes
    const maxPriority = Math.max(
        ...nodes
            .filter(node => (now - node.createdAt) >= RECENT_THRESHOLD_MS)
            .map(node => node.priority),
        -Infinity
    );

    // If all nodes are recent, use the max priority from all nodes
    const actualMaxPriority = maxPriority === -Infinity
        ? Math.max(...nodes.map(node => node.priority))
        : maxPriority;

    const PRIORITY_BOOST = Math.max(1000000, actualMaxPriority + 1000);

    return [...nodes].sort((a, b) => {
        // Check if nodes were created recently
        const aIsRecent = (now - a.createdAt) < RECENT_THRESHOLD_MS;
        const bIsRecent = (now - b.createdAt) < RECENT_THRESHOLD_MS;

        // Calculate effective priority (boost recent nodes above max priority)
        const aEffectivePriority = aIsRecent ? actualMaxPriority + PRIORITY_BOOST : a.priority;
        const bEffectivePriority = bIsRecent ? actualMaxPriority + PRIORITY_BOOST : b.priority;

        const priorityDiff = aEffectivePriority - bEffectivePriority;
        if (priorityDiff !== 0) {
            return priorityDiff;
        }
        // If effective priorities are equal, sort by createdAt ascending (older first)
        return a.createdAt - b.createdAt;
    });
};

export const useTreeNodes = (client: WorkflowyClient, rootId: string) => {
    const [nodeCache, setNodeCache] = useState<Record<string, WorkflowyNode>>({});
    const [childrenCache, setChildrenCache] = useState<Record<string, string[]>>({}); // parentId -> childIds
    const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
    const [loadingIds, setLoadingIds] = useState<Set<string>>(new Set());
    const [backgroundLoadingIds, setBackgroundLoadingIds] = useState<Set<string>>(new Set());
    const [error, setError] = useState<string | null>(null);

    const fetchChildren = useCallback(async (parentId: string) => {
        // Avoid double fetching if already loading
        // But allow re-fetching if forced (e.g. refresh) - handled by caller logic?
        // For now, simple check.
        // if (loadingIds.has(parentId)) return;

        setLoadingIds(prev => new Set(prev).add(parentId));
        try {
            const response = await client.listNodes(parentId);
            // Sort nodes so that newly created nodes appear at the end
            const children = sortNodesWithNewAtEnd(response.nodes);

            setNodeCache(prev => {
                const next = { ...prev };
                children.forEach(child => {
                    next[child.id] = child;
                });
                return next;
            });

            setChildrenCache(prev => ({
                ...prev,
                [parentId]: children.map(c => c.id)
            }));
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Unknown error');
        } finally {
            setLoadingIds(prev => {
                const next = new Set(prev);
                next.delete(parentId);
                return next;
            });
        }
    }, [client]);

    // Initial fetch
    useEffect(() => {
        fetchChildren(rootId);
    }, [rootId, fetchChildren]);

    const toggleExpand = useCallback(async (nodeId: string) => {
        if (expandedIds.has(nodeId)) {
            setExpandedIds(prev => {
                const next = new Set(prev);
                next.delete(nodeId);
                return next;
            });
        } else {
            setExpandedIds(prev => new Set(prev).add(nodeId));
            // Always fetch to ensure fresh data or if not cached
            await fetchChildren(nodeId);
        }
    }, [expandedIds, fetchChildren]);

    const refreshNode = useCallback(async (nodeId: string) => {
        await fetchChildren(nodeId);
    }, [fetchChildren]);

    // Use refs to access current values without causing dependency changes
    const childrenCacheRef = useRef<Record<string, string[]>>({});
    const loadingIdsRef = useRef<Set<string>>(new Set());
    const backgroundLoadingIdsRef = useRef<Set<string>>(new Set());

    // Keep refs in sync with state
    useEffect(() => {
        childrenCacheRef.current = childrenCache;
    }, [childrenCache]);

    useEffect(() => {
        loadingIdsRef.current = loadingIds;
    }, [loadingIds]);

    useEffect(() => {
        backgroundLoadingIdsRef.current = backgroundLoadingIds;
    }, [backgroundLoadingIds]);

    const checkNode = useCallback(async (nodeId: string) => {
        // If we already have children info, don't fetch
        if (childrenCacheRef.current[nodeId] !== undefined) return;
        if (loadingIdsRef.current.has(nodeId) || backgroundLoadingIdsRef.current.has(nodeId)) return;

        setBackgroundLoadingIds(prev => new Set(prev).add(nodeId));
        try {
            const response = await client.listNodes(nodeId);
            // Sort nodes so that newly created nodes appear at the end
            const children = sortNodesWithNewAtEnd(response.nodes);

            setNodeCache(prev => {
                const next = { ...prev };
                children.forEach(child => {
                    next[child.id] = child;
                });
                return next;
            });

            setChildrenCache(prev => ({
                ...prev,
                [nodeId]: children.map(c => c.id)
            }));
        } catch (err) {
            // Silently fail for background checks or log
            // console.error(err);
        } finally {
            setBackgroundLoadingIds(prev => {
                const next = new Set(prev);
                next.delete(nodeId);
                return next;
            });
        }
    }, [client]);

    // Memoize visible nodes to avoid recalculating on every render
    const visibleNodes = useMemo(() => {
        const result: TreeNode[] = [];

        const traverse = (parentId: string, depth: number) => {
            const childIds = childrenCache[parentId] || [];
            for (const childId of childIds) {
                const node = nodeCache[childId];
                if (!node) continue;

                const isExpanded = expandedIds.has(childId);
                // If we have fetched children, we know if it has children (length > 0)
                // If we haven't fetched, rely on numChildren or assume true
                const cachedChildren = childrenCache[childId];
                let hasChildren = false;
                if (cachedChildren !== undefined) {
                    hasChildren = cachedChildren.length > 0;
                } else if (node.numChildren !== undefined) {
                    hasChildren = node.numChildren > 0;
                }

                result.push({
                    node,
                    parentId, // Add parentId here
                    depth,
                    isExpanded,
                    hasChildren,
                    isLoading: loadingIds.has(childId)
                });

                if (isExpanded) {
                    traverse(childId, depth + 1);
                }
            }
        };

        traverse(rootId, 0);
        return result;
    }, [childrenCache, nodeCache, expandedIds, loadingIds, rootId]);

    // Track which nodes we've already initiated checks for to avoid duplicate checks
    const checkedNodesRef = useRef<Set<string>>(new Set());

    // Reset checked nodes when rootId changes
    useEffect(() => {
        checkedNodesRef.current.clear();
    }, [rootId]);

    // Automatically check nodes that don't have numChildren defined
    useEffect(() => {
        // Only check nodes that:
        // 1. Don't have numChildren defined
        // 2. Don't have children cached
        // 3. Haven't been checked yet
        // 4. Aren't currently loading
        visibleNodes.forEach(({ node }) => {
            if (
                node.numChildren === undefined &&
                childrenCache[node.id] === undefined &&
                !checkedNodesRef.current.has(node.id) &&
                !loadingIds.has(node.id) &&
                !backgroundLoadingIds.has(node.id)
            ) {
                checkedNodesRef.current.add(node.id);
                checkNode(node.id);
            }
        });

        // Clean up checked nodes that now have cached children or numChildren
        checkedNodesRef.current.forEach((nodeId) => {
            const node = nodeCache[nodeId];
            if (
                node &&
                (childrenCache[nodeId] !== undefined || node.numChildren !== undefined)
            ) {
                checkedNodesRef.current.delete(nodeId);
            }
        });
    }, [visibleNodes, childrenCache, nodeCache, loadingIds, backgroundLoadingIds, checkNode]);

    return {
        visibleNodes,
        loading: loadingIds.has(rootId),
        error,
        refreshNode,
        toggleExpand,
        checkNode,
        expandedIds
    };
};
