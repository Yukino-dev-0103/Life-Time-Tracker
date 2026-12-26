/**
 * NW.js platform adapter (Stage 1).
 *
 * All direct NW.js API usage goes through this module so the rest of the app stays
 * renderer-agnostic and can also run in a normal browser (web preview/dev).
 */
export type Platform = 'nw' | 'browser';

type AnyNw = Record<string, any>;

function getNw(): AnyNw | null {
    if (typeof window === 'undefined') return null;
    const w = window as any;
    if (w.nw) return w.nw as AnyNw;
    if (typeof w.require === 'function') {
        try {
            const mod = w.require('nw');
            if (mod) return mod as AnyNw;
        } catch {
            /* not in NW.js */
        }
        try {
            const gui = w.require('nw.gui');
            if (gui) return gui as AnyNw;
        } catch {
            /* not in NW.js */
        }
    }
    return null;
}

const nw = getNw();

export const platform: Platform = nw ? 'nw' : 'browser';
export const isNw = platform === 'nw';

export function getCurrentWindow(): any | null {
    if (!nw) return null;
    return nw.Window?.get ? nw.Window.get() : null;
}

export function minimizeWindow(): void {
    getCurrentWindow()?.minimize?.();
}

export function toggleMaximizeWindow(): void {
    const win = getCurrentWindow();
    if (!win) return;
    if (win.isFullscreen || win.isFullscreen === undefined) {
        // fall through; NW Window has isFullscreen boolean in legacy, methods in modern
    }
    if (win.isMaximized) {
        win.isMaximized = false;
    } else {
        win.maximize?.();
    }
}

/** Bring the main window back to the foreground (used by global shortcuts). */
export function focusWindow(): void {
    const win = getCurrentWindow();
    if (!win) {
        window.focus?.();
        return;
    }
    try {
        win.restore?.();
        win.show?.();
        win.focus?.();
    } catch {
        /* ignore */
    }
}

export function closeWindow(): void {
    const win = getCurrentWindow();
    if (win) {
        win.close?.();
        win.hide?.();
    } else {
        window.close();
    }
}

export function enterFullscreen(): void {
    getCurrentWindow()?.enterFullscreen?.();
}

export function leaveFullscreen(): void {
    getCurrentWindow()?.leaveFullscreen?.();
}

export function openExternalLink(url: string): void {
    if (!url) return;
    if (nw?.Shell?.openExternal) {
        nw.Shell.openExternal(url);
    } else {
        window.open(url, '_blank', 'noopener,noreferrer');
    }
}

/** Register global shortcut (Ctrl+Shift+A by default). Returns an unregister function. */
export interface AppMenuItem {
    label?: string;
    key?: string;
    enabled?: boolean;
    click?: () => void;
    items?: AppMenuItem[];
}

function isMacPlatform(): boolean {
    const proc = (window as any).process;
    if (proc && proc.platform) return proc.platform === 'darwin';
    return /Mac/i.test(navigator.platform || '');
}

/**
 * Build and attach the application menubar. macOS gets the standard app menu via
 * createMacBuiltin (guarded so Windows does not call the macOS-only API).
 */
export function setAppMenu(menus: AppMenuItem[]): boolean {
    if (!nw?.Menu || !nw?.MenuItem) return false;
    const win = getCurrentWindow();
    if (!win) return false;
    const buildSubmenu = (items: AppMenuItem[]) => {
        const menu = new nw.Menu();
        for (const item of items) {
            const options: Record<string, unknown> = { label: item.label || '' };
            if (item.key) options.key = item.key;
            if (item.enabled !== undefined) options.enabled = item.enabled;
            if (item.click) options.click = item.click;
            if (item.items) options.submenu = buildSubmenu(item.items);
            menu.append(new nw.MenuItem(options));
        }
        return menu;
    };
    const menubar = new nw.Menu({ type: 'menubar' });
    if (isMacPlatform() && typeof menubar.createMacBuiltin === 'function') {
        menubar.createMacBuiltin('Life Time Tracker');
    }
    for (const item of menus) {
        const options: Record<string, unknown> = { label: item.label || '' };
        if (item.items) options.submenu = buildSubmenu(item.items);
        if (item.click) options.click = item.click;
        if (item.enabled !== undefined) options.enabled = item.enabled;
        menubar.append(new nw.MenuItem(options));
    }
    win.menu = menubar;
    return true;
}

export function registerGlobalShortcut(accelerator: string, handler: () => void): () => void {
    if (!nw?.Shortcut || !nw?.App?.registerGlobalHotKey) return () => undefined;
    const shortcut = new nw.Shortcut({ key: accelerator, active: handler, failed: () => undefined });
    try {
        nw.App.registerGlobalHotKey(shortcut);
    } catch {
        return () => undefined;
    }
    return () => {
        try {
            nw.App.unregisterGlobalHotKey(shortcut);
        } catch {
            /* ignore */
        }
    };
}

/**
 * Start the embedded tracker backend process.
 *
 * Stage 1 skeleton: delegates to a host bridge (`window.__LTT_BACKEND__`) when present
 * (provided by the NW.js node-main/main process later), otherwise reports browser mode.
 */
export interface BackendBridge {
    start(): Promise<void>;
    stop(): Promise<void>;
    isRunning(): boolean;
}

export function getBackendBridge(): BackendBridge | null {
    const w = window as any;
    return (w.__LTT_BACKEND__ as BackendBridge | undefined) ?? null;
}

export function startBackend(): Promise<void> {
    const bridge = getBackendBridge();
    if (!bridge) return Promise.reject(new Error('Backend bridge unavailable (browser mode)'));
    return bridge.start();
}

export function stopBackend(): Promise<void> {
    const bridge = getBackendBridge();
    if (!bridge) return Promise.resolve();
    return bridge.stop();
}
