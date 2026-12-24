import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { fetchRoutine } from '../api/client';
import { useT } from '../i18n/useT';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/StateViews';
import { formatDuration } from '../utils/format';

interface RoutineItem {
    _id: unknown;
    totalTime: number;
    count: number;
}

type RoutineData = {
    project: RoutineItem[];
    classes: RoutineItem[];
    tags: RoutineItem[];
    task: RoutineItem[];
    version: RoutineItem[];
};

const SECTIONS: { key: keyof RoutineData; labelKey: string }[] = [
    { key: 'classes', labelKey: 'routine.classes' },
    { key: 'tags', labelKey: 'routine.tags' },
    { key: 'project', labelKey: 'routine.projects' },
    { key: 'version', labelKey: 'routine.versions' },
    { key: 'task', labelKey: 'routine.tasks' }
];

function itemLabel(item: RoutineItem): string {
    const id = item._id;
    if (id && typeof id === 'object') {
        const obj = id as Record<string, unknown>;
        if (typeof obj.name === 'string' && obj.name) return obj.name;
        if (typeof obj._id === 'string') return obj._id;
        return JSON.stringify(obj);
    }
    return String(id ?? '-');
}

export default function Routine() {
    const t = useT();
    const [start, setStart] = useState(() => dayjs().startOf('month').format('YYYY-MM-DD'));
    const [end, setEnd] = useState(() => dayjs().format('YYYY-MM-DD'));

    const params = useMemo(
        () => ({
            start: dayjs(start).startOf('day').toISOString(),
            end: dayjs(end).endOf('day').toISOString()
        }),
        [start, end]
    );
    const query = useQuery({
        queryKey: ['routine', params.start, params.end],
        queryFn: () => fetchRoutine(params),
        enabled: !!start && !!end
    });
    const data = query.data as RoutineData | undefined;
    const allEmpty = data ? SECTIONS.every((s) => (data[s.key] ?? []).length === 0) : false;

    return (
        <div className="page routine-page">
            <div className="page-header">
                <div>
                    <h1>{t('routine.title')}</h1>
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
                </div>
            </div>
            {query.isLoading ? (
                <section className="panel">
                    <LoadingState label={t('common.loading')} />
                </section>
            ) : query.isError ? (
                <section className="panel">
                    <ErrorState
                        message={t('common.error')}
                        retryLabel={t('common.retry')}
                        onRetry={() => query.refetch()}
                    />
                </section>
            ) : !data || allEmpty ? (
                <section className="panel">
                    <EmptyState>{t('routine.empty')}</EmptyState>
                </section>
            ) : (
                <div className="routine-grid">
                    {SECTIONS.map((section) => {
                        const items = data[section.key] ?? [];
                        return (
                            <section key={section.key} className="panel routine-section">
                                <div className="panel-header">
                                    <h2>{t(section.labelKey)}</h2>
                                    <span className="badge">{items.length}</span>
                                </div>
                                {items.length === 0 ? (
                                    <div className="muted routine-empty">-</div>
                                ) : (
                                    <div className="routine-list">
                                        {items.map((item, index) => (
                                            <div key={`${section.key}-${index}`} className="routine-row">
                                                <span className="routine-label">{itemLabel(item)}</span>
                                                <span className="routine-meta">
                                                    {formatDuration(item.totalTime)} ·{' '}
                                                    {t('routine.count', { count: item.count })}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </section>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
