import { describe, it, expect, vi, beforeEach } from 'vitest';
import { WorkflowyClient } from '../src/api/client';

describe('WorkflowyClient', () => {
    let client: WorkflowyClient;
    const apiKey = 'test-api-key';

    beforeEach(() => {
        client = new WorkflowyClient(apiKey);
        global.fetch = vi.fn() as any;
    });

    it('should list nodes', async () => {
        const mockResponse = {
            nodes: [
                { id: '1', name: 'Node 1', priority: 1, createdAt: 123, modifiedAt: 123, completedAt: null, note: null, data: {} },
            ],
        };

        (global.fetch as any).mockResolvedValue({
            ok: true,
            json: async () => mockResponse,
        });

        const result = await client.listNodes();
        expect(result).toEqual(mockResponse);
        expect(global.fetch).toHaveBeenCalledWith(
            'https://workflowy.com/api/v1/nodes?parent_id=None',
            expect.objectContaining({
                headers: expect.objectContaining({
                    Authorization: `Bearer ${apiKey}`,
                }),
            })
        );
    });

    it('should create a node', async () => {
        (global.fetch as any).mockResolvedValue({
            ok: true,
            json: async () => ({}),
        });

        const params = { parent_id: 'home', name: 'New Node' };
        await client.createNode(params);

        expect(global.fetch).toHaveBeenCalledWith(
            'https://workflowy.com/api/v1/nodes',
            expect.objectContaining({
                method: 'POST',
                body: JSON.stringify(params),
            })
        );
    });

    it('should create a node at the bottom by default', async () => {
        (global.fetch as any).mockResolvedValue({
            ok: true,
            json: async () => ({}),
        });

        const params = { parent_id: 'home', name: 'New Node', position: 'bottom' as const };
        await client.createNode(params);

        expect(global.fetch).toHaveBeenCalledWith(
            'https://workflowy.com/api/v1/nodes',
            expect.objectContaining({
                method: 'POST',
                body: JSON.stringify(params),
            })
        );
    });

    it('should update a node', async () => {
        (global.fetch as any).mockResolvedValue({
            ok: true,
            json: async () => ({}),
        });

        const params = { name: 'Updated Name' };
        await client.updateNode('123', params);

        expect(global.fetch).toHaveBeenCalledWith(
            'https://workflowy.com/api/v1/nodes/123',
            expect.objectContaining({
                method: 'POST',
                body: JSON.stringify(params),
            })
        );
    });

    it('should delete a node', async () => {
        (global.fetch as any).mockResolvedValue({
            ok: true,
            json: async () => ({}),
        });

        await client.deleteNode('123');

        expect(global.fetch).toHaveBeenCalledWith(
            'https://workflowy.com/api/v1/nodes/123',
            expect.objectContaining({
                method: 'DELETE',
            })
        );
    });

    it('should move a node', async () => {
        (global.fetch as any).mockResolvedValue({
            ok: true,
            json: async () => ({}),
        });

        const params = { parent_id: 'new-parent', priority: 5 };
        await client.moveNode('123', params);

        expect(global.fetch).toHaveBeenCalledWith(
            'https://workflowy.com/api/v1/nodes/123/move',
            expect.objectContaining({
                method: 'POST',
                body: JSON.stringify(params),
            })
        );
    });

    it('should complete a node', async () => {
        (global.fetch as any).mockResolvedValue({
            ok: true,
            json: async () => ({}),
        });

        await client.completeNode('123');

        expect(global.fetch).toHaveBeenCalledWith(
            'https://workflowy.com/api/v1/nodes/123/complete',
            expect.objectContaining({
                method: 'POST',
            })
        );
    });

    it('should uncomplete a node', async () => {
        (global.fetch as any).mockResolvedValue({
            ok: true,
            json: async () => ({}),
        });

        await client.uncompleteNode('123');

        expect(global.fetch).toHaveBeenCalledWith(
            'https://workflowy.com/api/v1/nodes/123/uncomplete',
            expect.objectContaining({
                method: 'POST',
            })
        );
    });

    it('should handle API errors', async () => {
        (global.fetch as any).mockResolvedValue({
            ok: false,
            status: 400,
            statusText: 'Bad Request',
            text: async () => 'Invalid parameters',
        });

        await expect(client.listNodes()).rejects.toThrow('API Error: 400 Bad Request - Invalid parameters');
    });
});
