import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent, type RefObject } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CircleDot } from 'lucide-react';
import { fetchTags } from '../api/client';
import { useAppStore } from '../stores/appStore';
import { useT } from '../i18n/useT';
import { resolveClassIcon } from '../utils/classIcon';

interface QuickTextEditorProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    rows?: number;
    autoFocus?: boolean;
    /** Called on Ctrl+Enter (when the suggestion menu is closed). */
    onSubmit?: () => void;
    /** Called on Escape (when the suggestion menu is closed). */
    onEscape?: () => void;
    inputRef?: RefObject<HTMLTextAreaElement | null>;
}

interface TriggerToken {
    kind: 'tag' | 'class';
    query: string;
    start: number;
}

type MenuOption =
    | { kind: 'create-tag'; name: string }
    | { kind: 'existing-tag'; name: string }
    | { kind: 'class'; cls: { _id: string; name: string; color?: string; icon?: string } };

/**
 * Multi-line editor with inline suggestions shared by the quick-capture and
 * stop-timer dialogs. Typing `#` lists existing tags (via `/tags`) and offers to
 * create a new tag from the typed keyword; selection inserts `#name `. Typing `{`
 * lists log classes (with their icons) and inserts `{CLASS} ` so the recorded
 * entry maps to that class's icon and color on the timeline.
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
    const classes = useAppStore((s) => s.classes);
    const internalRef = useRef<HTMLTextAreaElement>(null);
    const inputRef = externalRef ?? internalRef;
    const editorRef = useRef<HTMLDivElement>(null);
    const mirrorRef = useRef<HTMLDivElement>(null);
    const [token, setToken] = useState<TriggerToken | null>(null);
    const [menuIndex, setMenuIndex] = useState(0);
    const [menuPos, setMenuPos] = useState({ top: 34, left: 0 });
    const tagsQuery = useQuery({ queryKey: ['tags'], queryFn: fetchTags });

    useEffect(() => {
        if (autoFocus) inputRef.current?.focus();
    }, [autoFocus, inputRef]);

    const existingTags = (tagsQuery.data ?? []).map((tag) => tag.name).filter(Boolean);
    const keyword = (token?.query ?? '').trim();
    const normalizedKeyword = keyword.toLowerCase();
    const matchedTags = normalizedKeyword
        ? existingTags.filter((name) => name.toLowerCase().includes(normalizedKeyword))
        : existingTags;
    const hasExactTag = existingTags.some((name) => name.toLowerCase() === normalizedKeyword);
    const matchedClasses = normalizedKeyword
        ? classes.filter(
              (cls) =>
                  cls._id.toLowerCase().includes(normalizedKeyword) ||
                  (cls.name ?? '').toLowerCase().includes(normalizedKeyword)
          )
        : classes;

    let options: MenuOption[] = [];
    if (token?.kind === 'tag') {
        options = [
            ...(normalizedKeyword && !hasExactTag ? [{ kind: 'create-tag' as const, name: keyword }] : []),
            ...matchedTags.map((name) => ({ kind: 'existing-tag' as const, name }))
        ];
    } else if (token?.kind === 'class') {
        options = matchedClasses.map((cls) => ({
            kind: 'class' as const,
            cls: { _id: cls._id, name: cls.name, color: cls.color, icon: cls.icon }
        }));
    }
    const menuOpen = token !== null;

    const detectToken = (text: string, caret: number): TriggerToken | null => {
        const before = text.slice(0, caret);
        const classMatch = before.match(/(?:^|[\s\u4e00-\u9fff])\{([^\s{}]*)$/);
        if (classMatch) {
            return { kind: 'class', query: classMatch[1], start: caret - classMatch[1].length - 1 };
        }
        const tagMatch = before.match(/(?:^|[\s\u4e00-\u9fff])#([^\s#]*)$/);
        if (!tagMatch) return null;
        return { kind: 'tag', query: tagMatch[1], start: caret - tagMatch[1].length - 1 };
    };

    const syncToken = (text: string, caret: number) => {
        setToken(detectToken(text, caret));
        setMenuIndex(0);
    };

    // Position the suggestion menu next to the caret using a hidden mirror.
    useEffect(() => {
        if (!token) return;
        const ta = inputRef.current;
        const mirror = mirrorRef.current;
        const editor = editorRef.current;
        if (!ta || !mirror || !editor) return;
        mirror.style.width = `${ta.clientWidth}px`;
        mirror.textContent = value.slice(0, token.start);
        const marker = document.createElement('span');
        marker.textContent = '​';
        mirror.appendChild(marker);
        const maxLeft = Math.max(0, editor.clientWidth - 220);
        setMenuPos({
            top: marker.offsetTop + 30,
            left: Math.min(Math.max(0, marker.offsetLeft - 8), maxLeft)
        });
    }, [token, value, inputRef]);

    const applyToken = (insertText: string) => {
        if (!token) return;
        const ta = inputRef.current;
        const caret = ta?.selectionStart ?? value.length;
        const next = value.slice(0, token.start) + insertText + value.slice(caret);
        const nextPos = token.start + insertText.length;
        onChange(next);
        setToken(null);
        requestAnimationFrame(() => {
            ta?.focus();
            ta?.setSelectionRange(nextPos, nextPos);
        });
    };

    const applyOption = (option: MenuOption) => {
        if (option.kind === 'class') applyToken(`{${option.cls._id}} `);
        else applyToken(`#${option.name} `);
    };

    const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            if (menuOpen) setToken(null);
            else onEscape?.();
            return;
        }
        if (menuOpen && options.length) {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setMenuIndex((i) => (i + 1) % options.length);
                return;
            }
            if (e.key === 'ArrowUp') {
                e.preventDefault();
                setMenuIndex((i) => (i - 1 + options.length) % options.length);
                return;
            }
            if (e.key === 'Enter' || e.key === 'Tab') {
                e.preventDefault();
                applyOption(options[Math.min(menuIndex, options.length - 1)]);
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
        syncToken(next, e.target.selectionStart ?? next.length);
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
                onSelect={(e) => syncToken(e.currentTarget.value, e.currentTarget.selectionStart ?? 0)}
                onBlur={() => window.setTimeout(() => setToken(null), 120)}
            />
            <div className="quick-capture-input quick-capture-mirror" ref={mirrorRef} aria-hidden="true" />
            {menuOpen ? (
                <div
                    className="quick-tag-menu"
                    style={{ top: menuPos.top, left: menuPos.left }}
                    onMouseDown={(e) => e.preventDefault()}
                >
                    {options.length ? (
                        options.map((option, index) => {
                            const active = index === menuIndex;
                            if (option.kind === 'class') {
                                const cls = option.cls;
                                const resolved = resolveClassIcon(cls);
                                const Icon = resolved?.Icon ?? CircleDot;
                                return (
                                    <button
                                        key={`class-${cls._id}`}
                                        type="button"
                                        className={'quick-tag-item' + (active ? ' active' : '')}
                                        onMouseEnter={() => setMenuIndex(index)}
                                        onClick={() => applyOption(option)}
                                    >
                                        <span className="quick-tag-item-main">
                                            <span
                                                className="class-icon-dot"
                                                style={{ background: cls.color || '#6366f1' }}
                                            >
                                                <Icon size={12} color="#fff" strokeWidth={2.2} />
                                            </span>
                                            <span>{cls.name || cls._id}</span>
                                        </span>
                                        <span className="quick-tag-badge mono">{cls._id}</span>
                                    </button>
                                );
                            }
                            return (
                                <button
                                    key={`${option.kind}-${option.name}`}
                                    type="button"
                                    className={'quick-tag-item' + (active ? ' active' : '')}
                                    onMouseEnter={() => setMenuIndex(index)}
                                    onClick={() => applyOption(option)}
                                >
                                    <span>{option.name}</span>
                                    {option.kind === 'create-tag' ? (
                                        <span className="quick-tag-badge">{t('quickCapture.newTag')}</span>
                                    ) : null}
                                </button>
                            );
                        })
                    ) : (
                        <div className="quick-tag-empty">
                            {token?.kind === 'class'
                                ? t('quickCapture.classEmpty')
                                : tagsQuery.isLoading
                                  ? t('quickCapture.tagLoading')
                                  : t('quickCapture.tagEmpty')}
                        </div>
                    )}
                </div>
            ) : null}
        </div>
    );
}
