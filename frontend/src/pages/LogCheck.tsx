import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { AlertTriangle, CheckCircle2, PlayCircle, XCircle } from 'lucide-react';
import { checkLogContent } from '../api/client';
import { useT } from '../i18n/useT';
import { EmptyState, ErrorState } from '../components/ui/StateViews';

interface CheckIssue {
    date?: string;
    origin?: string | string[];
    message?: string;
    type?: string;
    index?: number | number[];
}

interface CheckResultDay {
    date: string;
    warns: CheckIssue[];
    errors: CheckIssue[];
}

function issueText(issue: CheckIssue): string {
    const origin = Array.isArray(issue.origin) ? issue.origin.join(' / ') : issue.origin;
    return `${issue.message ?? ''}${origin ? ` · ${origin}` : ''}`;
}

export default function LogCheck() {
    const t = useT();
    const [start, setStart] = useState(() => dayjs().subtract(30, 'day').format('YYYY-MM-DD'));
    const [end, setEnd] = useState(() => dayjs().format('YYYY-MM-DD'));
    const [inputError, setInputError] = useState('');

    const mutation = useMutation({
        mutationFn: () => checkLogContent({ start, end }),
        onSuccess: () => setInputError('')
    });

    const runCheck = () => {
        if (!start || !end) {
            setInputError(t('logCheck.needRange'));
            return;
        }
        const diff = dayjs(end).diff(dayjs(start), 'day');
        if (diff < 0 || diff > 90) {
            setInputError(t('logCheck.needRange'));
            return;
        }
        mutation.mutate();
    };

    const results = (mutation.data ?? []) as unknown as CheckResultDay[];

    return (
        <div className="page log-check-page">
            <div className="page-header">
                <div>
                    <h1>{t('logCheck.title')}</h1>
                </div>
                <div className="header-actions">
                    <input
                        className="input date-input"
                        type="date"
                        value={start}
                        onChange={(e) => setStart(e.target.value)}
                    />
                    <span className="muted">~</span>
                    <input
                        className="input date-input"
                        type="date"
                        value={end}
                        onChange={(e) => setEnd(e.target.value)}
                    />
                    <button type="button" className="btn btn-primary" disabled={mutation.isPending} onClick={runCheck}>
                        <PlayCircle size={14} /> {mutation.isPending ? t('logCheck.scanning') : t('logCheck.start')}
                    </button>
                </div>
            </div>
            {inputError ? <div className="form-error">{inputError}</div> : null}
            <section className="panel">
                {!mutation.data && !mutation.isError ? (
                    <EmptyState>{t('logCheck.start')}</EmptyState>
                ) : mutation.isError ? (
                    <ErrorState message={t('logCheck.failed')} retryLabel={t('common.retry')} onRetry={runCheck} />
                ) : results.length === 0 ? (
                    <div className="check-passed">
                        <CheckCircle2 size={22} />
                        <span>{t('logCheck.passed')}</span>
                    </div>
                ) : (
                    <div className="check-results">
                        <div className="check-summary">
                            <AlertTriangle size={16} />
                            <span>{t('logCheck.issues', { count: results.length })}</span>
                        </div>
                        {results.map((result) => (
                            <div key={result.date} className="check-day">
                                <div className="check-day-head">
                                    <span className="check-date">{result.date}</span>
                                    <span className="badge badge-negative">
                                        {t('logCheck.errors')}: {result.errors?.length ?? 0}
                                    </span>
                                    <span className="badge badge-warning">
                                        {t('logCheck.warns')}: {result.warns?.length ?? 0}
                                    </span>
                                </div>
                                {result.errors?.map((issue, idx) => (
                                    <div key={`e-${idx}`} className="check-issue check-issue-error">
                                        <XCircle size={13} /> {issueText(issue)}
                                    </div>
                                ))}
                                {result.warns?.map((issue, idx) => (
                                    <div key={`w-${idx}`} className="check-issue">
                                        <AlertTriangle size={13} /> {issueText(issue)}
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}
