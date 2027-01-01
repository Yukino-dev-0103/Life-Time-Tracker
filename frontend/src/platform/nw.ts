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

let windowMaximized = false;
let windowMinimized = false;
let windowStateInitialized = false;
let windowStateListeners: Array<() => void> = [];

function notifyWindowState(): void {
    for (const listener of windowStateListeners) {
        try {
            listener();
        } catch {
            /* ignore listener errors */
        }
    }
}

function ensureWindowStateTracking(): void {
    if (windowStateInitialized) return;
    const win = getCurrentWindow();
    if (!win) return;
    windowStateInitialized = true;
    try {
        if (typeof win.isMaximized === 'boolean') windowMaximized = win.isMaximized;
    } catch {
        /* ignore */
    }
    const bind = (event: string, handler: () => void) => {
        try {
            win.on?.(event, handler);
        } catch {
            /* ignore */
        }
    };
    bind('maximize', () => {
        windowMaximized = true;
        notifyWindowState();
    });
    bind('unmaximize', () => {
        windowMaximized = false;
        notifyWindowState();
    });
    bind('minimize', () => {
        windowMinimized = true;
        notifyWindowState();
    });
    bind('restore', () => {
        windowMinimized = false;
        notifyWindowState();
    });
}

/** Whether the NW.js window is currently maximized (restored to work area, not fullscreen). */
export function isWindowMaximized(): boolean {
    ensureWindowStateTracking();
    return windowMaximized;
}

/** Subscribe to maximize/unmaximize state changes. Returns an unsubscribe function. */
export function subscribeWindowStateChange(listener: () => void): () => void {
    ensureWindowStateTracking();
    windowStateListeners.push(listener);
    return () => {
        windowStateListeners = windowStateListeners.filter((item) => item !== listener);
    };
}

/** Windows-style maximize toggle: maximize to the work area or restore to the previous size. */
export function toggleMaximizeWindow(): void {
    const win = getCurrentWindow();
    if (!win) return;
    ensureWindowStateTracking();
    if (windowMaximized) {
        win.unmaximize?.();
        windowMaximized = false;
    } else {
        win.maximize?.();
        windowMaximized = true;
    }
    notifyWindowState();
}

/** Bring the main window back to the foreground without un-maximizing it. */
export function focusWindow(): void {
    const win = getCurrentWindow();
    if (!win) {
        window.focus?.();
        return;
    }
    ensureWindowStateTracking();
    try {
        // Only call restore() when minimized: on a maximized window restore() would
        // undo the maximization and shrink the window.
        if (windowMinimized) {
            win.restore?.();
            windowMinimized = false;
        }
        if (typeof win.show === 'function') win.show();
        win.focus?.();
    } catch {
        /* ignore */
    }
}

/** Close the application window (Windows title-bar close logic). */
export function closeWindow(): void {
    const win = getCurrentWindow();
    if (win) {
        win.close?.();
    } else {
        window.close();
    }
}

export type QuickPopupKind = 'quick' | 'stop';

let activeQuickPopup: AnyNw | null = null;
let activeQuickPopupKind: QuickPopupKind | null = null;

/**
 * Open a standalone small popup window (used by the global quick-capture shortcuts)
 * so the main application window stays untouched in the background or maximized.
 * Returns false when not running in NW.js so callers can fall back to the in-app modal.
 */
export function openQuickPopupWindow(kind: QuickPopupKind, language?: string): boolean {
    const winApi = nw?.Window;
    if (!winApi?.open) return false;
    try {
        if (activeQuickPopup && activeQuickPopupKind === kind) {
            activeQuickPopup.show?.();
            activeQuickPopup.focus?.();
            return true;
        }
        if (activeQuickPopup) {
            activeQuickPopup.close?.(true);
            activeQuickPopup = null;
            activeQuickPopupKind = null;
        }
    } catch {
        activeQuickPopup = null;
        activeQuickPopupKind = null;
    }

    const base = window.location.href.split('#')[0].split('?')[0];
    const query = `popup=${kind}${language ? `&lang=${encodeURIComponent(language)}` : ''}`;
    const url = `${base}?${query}`;
    const options = {
        width: 460,
        height: 520,
        min_width: 460,
        min_height: 520,
        frame: false,
        transparent: true,
        resizable: false,
        always_on_top: true,
        show_in_taskbar: false,
        position: 'center',
        focus: true
    };
    let registered = false;
    const register = (win: AnyNw) => {
        if (!win || registered) return;
        registered = true;
        activeQuickPopup = win;
        activeQuickPopupKind = kind;
        try {
            win.setAlwaysOnTop?.(true);
            win.setShowInTaskbar?.(false);
            win.focus?.();
        } catch {
            /* ignore */
        }
        try {
            win.on?.('closed', () => {
                if (activeQuickPopup === win) {
                    activeQuickPopup = null;
                    activeQuickPopupKind = null;
                }
            });
        } catch {
            /* ignore */
        }
    };
    try {
        const opened = winApi.open(url, options, register);
        if (opened) register(opened);
        return true;
    } catch {
        return false;
    }
}

export function openQuickCapturePopup(language?: string): boolean {
    return openQuickPopupWindow('quick', language);
}

export function openStopTimerPopup(language?: string): boolean {
    return openQuickPopupWindow('stop', language);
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
