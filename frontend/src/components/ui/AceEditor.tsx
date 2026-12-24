import { useEffect, useRef } from 'react';
import ace from 'ace-builds/src-noconflict/ace';
import 'ace-builds/src-noconflict/mode-text';
import 'ace-builds/src-noconflict/theme-chrome';

interface AceEditorProps {
    value: string;
    onChange: (value: string) => void;
    height?: number;
}

export default function AceEditor({ value, onChange, height = 520 }: AceEditorProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const editorRef = useRef<any>(null);
    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;

    useEffect(() => {
        if (!containerRef.current) return;
        const editor = ace.edit(containerRef.current);
        editor.setTheme('ace/theme/chrome');
        editor.session.setMode('ace/mode/text');
        editor.setOptions({
            fontSize: 13,
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
            wrap: true,
            showPrintMargin: false,
            tabSize: 2,
            useSoftTabs: true
        });
        editor.setValue(value, -1);
        editor.session.on('change', () => {
            onChangeRef.current(editor.getValue());
        });
        editorRef.current = editor;
        return () => {
            editor.destroy();
            editorRef.current = null;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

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
