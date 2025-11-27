import { useState } from 'react';

export interface PathItem {
    id: string;
    name: string;
}

export const useNavigation = (initialId: string = 'None') => {
    const [path, setPath] = useState<PathItem[]>([{ id: initialId, name: 'Home' }]);
    const [lastPoppedId, setLastPoppedId] = useState<string | undefined>(undefined);

    const currentId = path[path.length - 1]?.id || initialId;

    const navigateTo = (id: string, name: string) => {
        setPath((prev) => [...prev, { id, name }]);
        setLastPoppedId(undefined);
    };

    const navigateUp = () => {
        setPath((prev) => {
            if (prev.length <= 1) return prev;
            const popped = prev[prev.length - 1];
            if (popped) {
                setLastPoppedId(popped.id);
            }
            return prev.slice(0, -1);
        });
    };

    return { currentId, path, navigateTo, navigateUp, lastPoppedId };
};
