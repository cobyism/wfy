import type {
    WorkflowyNodeListResponse,
    CreateNodeParams,
    UpdateNodeParams,
    MoveNodeParams,
} from '../types/workflowy';

export class WorkflowyClient {
    private baseUrl = 'https://workflowy.com/api/v1';
    private apiKey: string;

    constructor(apiKey: string) {
        this.apiKey = apiKey;
    }

    private async request<T>(
        endpoint: string,
        options: RequestInit = {}
    ): Promise<T> {
        const url = `${this.baseUrl}${endpoint}`;
        const headers = {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
            ...options.headers,
        };

        const response = await fetch(url, {
            ...options,
            headers,
        });

        if (!response.ok) {
            const text = await response.text();
            throw new Error(`API Error: ${response.status} ${response.statusText} - ${text}`);
        }

        return response.json() as Promise<T>;
    }

    async listNodes(parentId: string = 'None'): Promise<WorkflowyNodeListResponse> {
        // GET /nodes?parent_id=...
        const params = new URLSearchParams({ parent_id: parentId });
        return this.request<WorkflowyNodeListResponse>(`/nodes?${params.toString()}`);
    }

    async createNode(params: CreateNodeParams): Promise<void> {
        await this.request('/nodes', {
            method: 'POST',
            body: JSON.stringify(params),
        });
    }

    async updateNode(id: string, params: UpdateNodeParams): Promise<void> {
        await this.request(`/nodes/${id}`, {
            method: 'POST',
            body: JSON.stringify(params),
        });
    }

    async deleteNode(id: string): Promise<void> {
        await this.request(`/nodes/${id}`, {
            method: 'DELETE',
        });
    }

    async moveNode(id: string, params: MoveNodeParams): Promise<void> {
        await this.request(`/nodes/${id}/move`, {
            method: 'POST',
            body: JSON.stringify(params),
        });
    }

    async completeNode(id: string): Promise<void> {
        await this.request(`/nodes/${id}/complete`, {
            method: 'POST',
        });
    }

    async uncompleteNode(id: string): Promise<void> {
        await this.request(`/nodes/${id}/uncomplete`, {
            method: 'POST',
        });
    }
}
