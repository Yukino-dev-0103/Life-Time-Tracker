/// <reference types="vite/client" />

interface ImportMetaEnv {
    readonly VITE_API_BASE?: string;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}

declare module 'ace-builds/src-noconflict/ace';
declare module 'ace-builds/src-noconflict/mode-text';
declare module 'ace-builds/src-noconflict/theme-chrome';
