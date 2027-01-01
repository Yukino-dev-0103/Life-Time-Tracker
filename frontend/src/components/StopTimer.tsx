import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { Square, X } from 'lucide-react';
import { useToastStore } from '../stores/toastStore';
import { useT } from '../i18n/useT';
import { formatDuration } from '../utils/format';
import {
    buildEditableText,
    buildLogBody,
    extractQuickClasses,
    finishActiveTimer,
    readActiveTimer,
    toggleClassInText
} from '../utils/quickTimer';
import QuickTextEditor from './QuickTextEditor';
import ClassChips from './ClassChips';
import { notifyDataChanged } from '../utils/crossWindow';

/**
 * Stop-timer dialog: opened by the end-timer shortcut while an activity is being timed.
 * Shows start/end time and elapsed duration; the content stays editable (including
 * `#tag` selection). On confirm the start line is rewritten as a `start~end` range
 * record with the edited content and imported.
 */
export default function StopTimer({ onClose, popup }: { onClose: () => void; popup?: boolean }) {
    const t = useT();
    const queryClient = useQueryClient();
    const pushToast = useToastStore((s) => s.pushToast);
    const [timer] = useState(readActiveTimer);
    const [endedAt] = useState(() => dayjs());
    const [content, setContent] = useState(() => (timer ? buildEditableText(timer) : ''));
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    if (!timer) return null;

    const startMoment = dayjs(timer.startedAt);
    const minutes = Math.max(0, endedAt.diff(startMoment, 'minute'));
    const sameDay = startMoment.format('YYYY-MM-DD') === endedAt.format('YYYY-MM-DD');
    const canSubmit = content.trim().length > 0 && !saving;

    const submit = async () => {
        const text = content.replace(/\s*\n+\s*/g, ' ').trim();
        if (!text || saving) return;
        setSaving(true);
        try {
            const entry = buildLogBody(text, t('quickCapture.defaultTag'));
            await finishActiveTimer(timer, endedAt, entry.body);
            queryClient.invalidateQueries();
            notifyDataChanged();
            pushToast(t('quickCapture.stopped', { duration: formatDuration(minutes) }), 'success');
            onClose();
        } catch {
            pushToast(t('quickCapture.stopFailed'), 'error');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div
            className={'quick-capture-backdrop' + (popup ? ' popup-mode' : '')}
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div className="quick-capture" role="dialog" aria-modal="true" aria-label={t('quickCapture.stopTitle')}>
                <div className="quick-capture-head">
                    <span className="quick-capture-title">
                        {t('quickCapture.stopTitle')}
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
                    <span className="quick-capture-date">{startMoment.format('YYYY/MM/DD')}</span>
                    <span className="quick-capture-clock">
                        {timer.startTime} → {endedAt.format('H:mm')}
                    </span>
                </div>
                <QuickTextEditor
                    value={content}
                    onChange={setContent}
                    placeholder={t('quickCapture.stopPlaceholder')}
                    rows={5}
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
                        {t('quickCapture.elapsed')}
                        {sameDay ? '' : ` · ${endedAt.format('YYYY/MM/DD')}`} ·{' '}
                        <strong className="timer-duration">{formatDuration(minutes)}</strong>
                    </span>
                    <button
                        type="button"
                        className="quick-capture-submit"
                        title={t('quickCapture.confirmHint')}
                        disabled={!canSubmit}
                        onClick={() => void submit()}
                    >
                        <Square size={14} fill="currentColor" />
                        <span>{saving ? t('quickCapture.saving') : t('quickCapture.stopConfirm')}</span>
                    </button>
                </div>
            </div>
        </div>
    );
}
