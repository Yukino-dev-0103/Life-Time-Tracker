import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { Send, X } from 'lucide-react';
import { useToastStore } from '../stores/toastStore';
import { useT } from '../i18n/useT';
import QuickTextEditor from './QuickTextEditor';
import ClassChips from './ClassChips';
import { notifyDataChanged } from '../utils/crossWindow';
import {
    appendLogLine,
    buildLogLine,
    extractQuickClasses,
    finishActiveTimer,
    readActiveTimer,
    toggleClassInText,
    writeActiveTimer
} from '../utils/quickTimer';

const DRAFT_KEY = 'ltt-quick-capture-draft';

function readDraft(): string {
    try {
        return window.localStorage.getItem(DRAFT_KEY) ?? '';
    } catch {
        return '';
    }
}

function writeDraft(value: string): void {
    try {
        if (value) window.localStorage.setItem(DRAFT_KEY, value);
        else window.localStorage.removeItem(DRAFT_KEY);
    } catch {
        /* ignore storage errors */
    }
}

/**
 * Quick time capture dialog.
 * Opens centered with the current date/time already captured, lets the user type
 * what they are doing (with `#tag` suggestions), and appends a timestamped line
 * to today's log file + DB.
 */
export default function QuickCapture({ onClose, popup }: { onClose: () => void; popup?: boolean }) {
    const t = useT();
    const queryClient = useQueryClient();
    const pushToast = useToastStore((s) => s.pushToast);
    const [capturedAt] = useState(() => dayjs());
    const [content, setContent] = useState(readDraft);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        writeDraft(content);
    }, [content]);

    const dateStr = capturedAt.format('YYYY-MM-DD');
    const timeStr = capturedAt.format('H:mm');
    const dateLabel = capturedAt.format('YYYY/MM/DD');
    const canSubmit = content.trim().length > 0 && !saving;

    const submit = async () => {
        const text = content.replace(/\s*\n+\s*/g, ' ').trim();
        if (!text || saving) return;
        setSaving(true);
        try {
            // If another activity is still being timed, close it at this moment first.
            const active = readActiveTimer();
            if (active) await finishActiveTimer(active, capturedAt);
            const entry = buildLogLine(timeStr, text, t('quickCapture.defaultTag'));
            await appendLogLine(dateStr, entry.line);
            writeActiveTimer({
                date: dateStr,
                startTime: timeStr,
                startedAt: capturedAt.toISOString(),
                line: entry.line,
                text: entry.text
            });
            queryClient.invalidateQueries();
            notifyDataChanged();
            writeDraft('');
            pushToast(t('quickCapture.started'), 'success');
            onClose();
        } catch {
            pushToast(t('quickCapture.saveFailed'), 'error');
        } finally {
            setSaving(false);
        }
    };

    useEffect(() => {
        const onGlobalKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onGlobalKey);
        return () => window.removeEventListener('keydown', onGlobalKey);
    }, [onClose]);

    return (
        <div
            className={'quick-capture-backdrop' + (popup ? ' popup-mode' : '')}
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div className="quick-capture" role="dialog" aria-modal="true" aria-label={t('quickCapture.title')}>
                <div className="quick-capture-head">
                    <span className="quick-capture-title">
                        {t('quickCapture.title')}
                        <span className="quick-capture-dot" />
                    </span>
                    <button
                        type="button"
                        className="icon-btn quick-capture-close"
                        title={t('common.close')}
                        onClick={onClose}
                    >
                        <X size={16} />
                    </button>
                </div>
                <div className="quick-capture-time">
                    <span className="quick-capture-date">{dateLabel}</span>
                    <span className="quick-capture-clock">{timeStr}</span>
                </div>
                <QuickTextEditor
                    value={content}
                    onChange={setContent}
                    placeholder={t('quickCapture.placeholder')}
                    rows={6}
                    autoFocus
                    onEscape={onClose}
                    onSubmit={() => void submit()}
                />
                <div className="quick-capture-classes">
                    <span className="quick-capture-classes-label">{t('quickCapture.classLabel')}</span>
                    <ClassChips
                        selected={extractQuickClasses(content).classes}
                        onToggle={(id) => setContent((prev) => toggleClassInText(prev, id))}
                    />
                </div>
                <div className="quick-capture-foot">
                    <span className="quick-capture-draft">
                        {t('quickCapture.draft')} · {content.length}
                    </span>
                    <button
                        type="button"
                        className="quick-capture-submit"
                        title={t('quickCapture.confirmHint')}
                        disabled={!canSubmit}
                        onClick={() => void submit()}
                    >
                        <Send size={15} />
                        <span>{saving ? t('settings.saving') : t('quickCapture.confirm')}</span>
                    </button>
                </div>
            </div>
        </div>
    );
}
