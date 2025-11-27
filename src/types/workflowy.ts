export interface WorkflowyNode {
    id: string;
    name: string;
    note: string | null;
    priority: number;
    data: {
        layoutMode?: string; // "bullets", "todo", "h1", "h2", "h3"
    };
    createdAt: number;
    modifiedAt: number;
    completedAt: number | null;
    numChildren?: number;
}

export interface WorkflowyNodeListResponse {
    nodes: WorkflowyNode[];
}

export interface CreateNodeParams {
    parent_id: string;
    name: string;
    note?: string;
    layoutMode?: string;
    position?: 'top' | 'bottom';
}

export interface UpdateNodeParams {
    name?: string;
    note?: string;
    layoutMode?: string;
}

export interface MoveNodeParams {
    parent_id: string;
    position?: 'top' | 'bottom';
}
