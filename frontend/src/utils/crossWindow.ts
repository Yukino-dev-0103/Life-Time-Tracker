const CHANNEL_NAME = 'ltt-data-sync';
const STORAGE_KEY = 'ltt-data-updated';

/** Tell other app windows (e.g. the main window after a quick-capture popup saved) to refresh data. */
export function notifyDataChanged(): void {
    try {
        window.localStorage.setItem(STORAGE_KEY, `${Date.now()}-${Math.random()}`);
    } catch {
        /* ignore storage errors */
    }
    try {
        if (typeof BroadcastChannel !== 'undefined') {
            const channel = new BroadcastChannel(CHANNEL_NAME);
            channel.postMessage('refresh');
            channel.close();
        }
    } catch {
        /* ignore */
    }
}

/** Subscribe to data-change notifications coming from other windows. Returns an unsubscribe function. */
export function subscribeDataChanged(handler: () => void): () => void {
    let channel: BroadcastChannel | null = null;
    try {
        if (typeof BroadcastChannel !== 'undefined') {
            channel = new BroadcastChannel(CHANNEL_NAME);
            channel.onmessage = () => handler();
        }
    } catch {
        channel = null;
    }
    const onStorage = (event: StorageEvent) => {
        if (event.key === STORAGE_KEY) handler();
    };
    window.addEventListener('storage', onStorage);
    return () => {
        try {
            channel?.close();
        } catch {
            /* ignore */
        }
        window.removeEventListener('storage', onStorage);
    };
}
