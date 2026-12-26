import {
    useEffect,
    useRef,
    useState,
    type ChangeEvent,
    type KeyboardEvent,
    type RefObject
} from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchTags } from '../api/client';
import { useT } from '../i18n/useT';

interface QuickTextEditorProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    rows?: number;
    autoFocus?: boolean;
    /** Called on Ctrl+Enter (when the tag menu is closed). */
    onSubmit?: () => void;
    /** Called on Escape (when the tag menu is closed). */
    onEscape?: () => void;
    inputRef?: RefObject<HTMLTextAreaElement | null>;
}

/**
 * Multi-line editor with inline `#tag` suggestions shared by the quick-capture
 * and stop-timer dialogs. Typing `#` lists existing tags (via `/tags`) and offers
 * to create a new tag from the typed keyword; selection inserts `#name `.
 */
export default function QuickTextEditor({
    value,
    onChange,
    placeholder,
    rows = 6,
    autoFocus,
    onSubmit,
    onEscape,
    inputRef: externalRef
}: QuickTextEditorProps) {
    const t = useT();
    const internalRef = useRef<HTMLTextAreaElement>(null);
    const inputRef = externalRef ?? internalRef;
    const editorRef = useRef<HTMLDivElement>(null);
    const mirrorRef = useRef<HTMLDivElement>(null);
    const [tagToken, setTagToken] = useState<{ query: string; start: number } | null>(null);
    const [menuIndex, setMenuIndex] = useState(0);
    const [menuPos, setMenuPos] = useState({ top: 34, left: 0 });
    const tagsQuery = useQuery({ queryKey: ['tags'], queryFn: fetchTags });

    useEffect(() => {
        if (autoFocus) inputRef.current?.focus();
    }, [autoFocus, inputRef]);

    const existingTags = (tagsQuery.data ?? []).map((tag) => tag.name).filter(Boolean);
    const tagKeyword = (tagToken?.query ?? '').trim();
    const normalizedKeyword = tagKeyword.toLowerCase();
    const matchedTags = normalizedKeyword
        ? existingTags.filter((name) => name.toLowerCase().includes(normalizedKeyword))
        : existingTags;
    const hasExactTag = existingTags.some((name) => name.toLowerCase() === normalizedKeyword);
    const tagOptions: Array<{ kind: 'create' | 'existing'; name: string }> = [
        ...(normalizedKeyword && !hasExactTag ? [{ kind: 'create' as const, name: tagKeyword }] : []),
        ...matchedTags.map((name) => ({ kind: 'existing' as const, name }))
    ];
    const menuOpen = tagToken !== null;

    const detectTagToken = (text: string, caret: number): { query: string; start: number } | null => {
        const before = text.slice(0, caret);
        const match = before.match(/(?:^|[\s\u4e00-\u9fff])#([^\s#]*)$/);
        if (!match) return null;
        return { query: match[1], start: caret - match[1].length - 1 };
    };

    const syncTagToken = (text: string, caret: number) => {
        setTagToken(detectTagToken(text, caret));
        setMenuIndex(0);
    };

    // Position the tag suggestion menu next to the caret using a hidden mirror.
    useEffect(() => {
        if (!tagToken) return;
        const ta = inputRef.current;
        const mirror = mirrorRef.current;
        const editor = editorRef.current;
        if (!ta || !mirror || !editor) return;
        mirror.style.width = `${ta.clientWidth}px`;
        mirror.textContent = value.slice(0, tagToken.start);
        const marker = document.createElement('span');
        marker.textContent = '​';
        mirror.appendChild(marker);
        const maxLeft = Math.max(0, editor.clientWidth - 220);
        setMenuPos({
            top: marker.offsetTop + 30,
            left: Math.min(Math.max(0, marker.offsetLeft - 8), maxLeft)
        });
    }, [tagToken, value, inputRef]);

    const applyTag = (name: string) => {
        if (!tagToken) return;
        const ta = inputRef.current;
        const caret = ta?.selectionStart ?? value.length;
        const insert = `#${name} `;
        const next = value.slice(0, tagToken.start) + insert + value.slice(caret);
        const nextPos = tagToken.start + insert.length;
        onChange(next);
        setTagToken(null);
        requestAnimationFrame(() => {
            ta?.focus();
            ta?.setSelectionRange(nextPos, nextPos);
        });
    };

    const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            if (menuOpen) setTagToken(null);
            else onEscape?.();
            return;
        }
        if (menuOpen && tagOptions.length) {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setMenuIndex((i) => (i + 1) % tagOptions.length);
                return;
            }
            if (e.key === 'ArrowUp') {
                e.preventDefault();
                setMenuIndex((i) => (i - 1 + tagOptions.length) % tagOptions.length);
                return;
            }
            if (e.key === 'Enter' || e.key === 'Tab') {
                e.preventDefault();
                applyTag(tagOptions[Math.min(menuIndex, tagOptions.length - 1)].name);
                return;
            }
        }
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            onSubmit?.();
        }
    };

    const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
        const next = e.target.value;
        onChange(next);
        syncTagToken(next, e.target.selectionStart ?? next.length);
    };

    return (
        <div className="quick-capture-editor" ref={editorRef}>
            <textarea
                ref={inputRef}
                className="quick-capture-input"
                value={value}
                placeholder={placeholder}
                rows={rows}
                onChange={handleChange}
                onKeyDown={onKeyDown}
                onSelect={(e) => syncTagToken(e.currentTarget.value, e.currentTarget.selectionStart ?? 0)}
                onBlur={() => window.setTimeout(() => setTagToken(null), 120)}
            />
            <div className="quick-capture-input quick-capture-mirror" ref={mirrorRef} aria-hidden="true" />
            {menuOpen ? (
                <div
                    className="quick-tag-menu"
                    style={{ top: menuPos.top, left: menuPos.left }}
                    onMouseDown={(e) => e.preventDefault()}
                >
                    {tagOptions.length ? (
                        tagOptions.map((option, index) => (
                            <button
                                key={`${option.kind}-${option.name}`}
                                type="button"
                                className={'quick-tag-item' + (index === menuIndex ? ' active' : '')}
                                onMouseEnter={() => setMenuIndex(index)}
                                onClick={() => applyTag(option.name)}
                            >
                                <span>{option.name}</span>
                                {option.kind === 'create' ? (
                                    <span className="quick-tag-badge">{t('quickCapture.newTag')}</span>
                                ) : null}
                            </button>
                        ))
                    ) : (
                        <div className="quick-tag-empty">
                            {tagsQuery.isLoading ? t('quickCapture.tagLoading') : t('quickCapture.tagEmpty')}
                        </div>
                    )}
                </div>
            ) : null}
        </div>
    );
}
