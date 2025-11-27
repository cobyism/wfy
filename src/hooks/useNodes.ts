import { useState, useEffect, useCallback } from 'react';
import { WorkflowyClient } from '../api/client';
import type { WorkflowyNode } from '../types/workflowy';

export const useNodes = (client: WorkflowyClient, parentId: string = 'None') => {
    const [nodes, setNodes] = useState<WorkflowyNode[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchNodes = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await client.listNodes(parentId);
            setNodes(response.nodes.sort((a, b) => a.priority - b.priority));
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Unknown error');
        } finally {
            setLoading(false);
        }
    }, [client, parentId]);

    useEffect(() => {
        fetchNodes();
    }, [fetchNodes]);

    return { nodes, loading, error, refresh: fetchNodes };
};
