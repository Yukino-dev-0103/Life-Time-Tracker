import { useEffect, useRef } from 'react';
import ace from 'ace-builds/src-noconflict/ace';
import 'ace-builds/src-noconflict/mode-text';
import 'ace-builds/src-noconflict/theme-chrome';
import { useAppStore } from '../../stores/appStore';

interface AceEditorProps {
    value: string;
    onChange: (value: string) => void;
    height?: number;
}

interface EditorMetrics {
    fontSize: number;
    lineHeight: number;
    letterSpacing: number;
}

function toNumber(value: unknown, fallback: number): number {
    const num = Number(value);
    return Number.isFinite(num) ? num : fallback;
}

function resolveMetrics(settings: Record<string, unknown> | null | undefined): EditorMetrics {
    const fontSize = Math.min(40, Math.max(10, toNumber(settings?.editorFontSize ?? 13, 13)));
    const minLineHeight = Math.ceil(fontSize * 1.15);
    const configuredLineHeight = toNumber(settings?.editorLineHeight ?? 15, 15);
    const lineHeight = Math.max(configuredLineHeight > 0 ? configuredLineHeight : minLineHeight, minLineHeight);
    const letterSpacing = Math.min(8, Math.max(0, toNumber(settings?.editorLetterSpacing ?? 0, 0)));
    return { fontSize, lineHeight, letterSpacing };
}

function applyMetrics(editor: any, metrics: EditorMetrics) {
    editor.setOption('fontSize', `${metrics.fontSize}px`);
    const container = editor.container as HTMLElement;
    container.style.lineHeight = `${metrics.lineHeight}px`;
    container.style.letterSpacing = metrics.letterSpacing ? `${metrics.letterSpacing}px` : '';
    editor.renderer.updateFontSize();
    editor.resize(true);
}

export default function AceEditor({ value, onChange, height = 520 }: AceEditorProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const editorRef = useRef<any>(null);
    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;
    const settings = useAppStore((s) => s.settings);
    const metrics = resolveMetrics(settings);
    const metricsRef = useRef(metrics);
    metricsRef.current = metrics;

    useEffect(() => {
        if (!containerRef.current) return;
        const editor = ace.edit(containerRef.current);
        editor.setTheme('ace/theme/chrome');
        editor.session.setMode('ace/mode/text');
        editor.setOptions({
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
            wrap: true,
            showPrintMargin: false,
            tabSize: 2,
            useSoftTabs: true
        });
        applyMetrics(editor, metricsRef.current);
        editor.setValue(value, -1);
        editor.session.on('change', () => {
            onChangeRef.current(editor.getValue());
        });
        editorRef.current = editor;
        return () => {
            editor.destroy();
            editorRef.current = null;
        };
    }, []);

    useEffect(() => {
        const editor = editorRef.current;
        if (editor) applyMetrics(editor, metrics);
    }, [metrics.fontSize, metrics.lineHeight, metrics.letterSpacing]);

    useEffect(() => {
        const editor = editorRef.current;
        if (editor && editor.getValue() !== value) {
            const cursor = editor.getCursorPosition();
            editor.setValue(value, -1);
            editor.moveCursorToPosition(cursor);
        }
    }, [value]);

    return <div ref={containerRef} className="ace-container" style={{ height }} />;
}
