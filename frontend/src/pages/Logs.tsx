import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import type { EChartsCoreOption } from 'echarts/core';
import { ChevronLeft, ChevronRight, Filter, LayoutList, ListTree, Search } from 'lucide-react';
import {
    fetchLogCount,
    fetchLogs,
    fetchLogsAggregate,
    fetchProjects,
    fetchTags,
    type Log,
    type Project
} from '../api/client';
import { useAppStore } from '../stores/appStore';
import { useT } from '../i18n/useT';
import EChart from '../components/ui/EChart';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/StateViews';
import { formatDuration } from '../utils/format';
import { resolveLogIcon, type ClassLike } from '../utils/classIcon';
import { bucketLabel, makeCalendarHeatmapOption } from './reports/common';

interface Filters {
    start: string;
    end: string;
    classId: string;
    projectId: string;
    tags: string;
}

const emptyFilters: Filters = { start: '', end: '', classId: '', projectId: '', tags: '' };
const PAGE_SIZE = 50;

export default function Logs() {
    const t = useT();
    const classes = useAppStore((s) => s.classes);
    const [filters, setFilters] = useState<Filters>(emptyFilters);
    const [applied, setApplied] = useState<Filters>(emptyFilters);
    const [page, setPage] = useState(1);
    const [view, setView] = useState<'table' | 'timeline'>('table');

    const projectsQuery = useQuery({ queryKey: ['projects-lite'], queryFn: () => fetchProjects() });
    const tagsQuery = useQuery({ queryKey: ['tags'], queryFn: fetchTags });
    const classMap = useMemo(() => new Map(classes.map((c) => [c._id, c])), [classes]);

    const queryParams = useMemo(
        () => ({
            start: applied.start ? dayjs(applied.start).startOf('day').toISOString() : undefined,
            end: applied.end ? dayjs(applied.end).endOf('day').toISOString() : undefined,
            classes: applied.classId || undefined,
            projects: applied.projectId || undefined,
            tags: applied.tags.trim() || undefined
        }),
        [applied]
    );

    const countQuery = useQuery({
        queryKey: ['logs-count', queryParams],
        queryFn: () => fetchLogCount(queryParams)
    });
    const total = countQuery.data?.count ?? 0;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

    const logsQuery = useQuery({
        queryKey: ['logs-page', queryParams, page],
        queryFn: () =>
            fetchLogs({
                ...queryParams,
                populate: true,
                sort: 'start:-1',
                skip: (page - 1) * PAGE_SIZE,
                limit: PAGE_SIZE
            })
    });

    const heatmapStart = applied.start ? dayjs(applied.start).startOf('year') : dayjs().startOf('year');
    const heatmapEnd = applied.end ? dayjs(applied.end).endOf('year') : dayjs().endOf('year');
    const heatYear = applied.start ? dayjs(applied.start).year() : dayjs().year();
    const heatQuery = useQuery({
        queryKey: ['logs-heatmap', heatmapStart.toISOString(), heatmapEnd.toISOString(), applied.classId],
        queryFn: () =>
            fetchLogsAggregate({
                sum: true,
                group: 'date.day',
                start: heatmapStart.toISOString(),
                end: heatmapEnd.toISOString(),
                classes: applied.classId || undefined
            })
    });
    const heatOption = useMemo(
        () => makeCalendarHeatmapOption(heatQuery.data ?? [], heatYear),
        [heatQuery.data, heatYear]
    );

    const update = (key: keyof Filters, value: string) => setFilters((f) => ({ ...f, [key]: value }));
    const apply = () => {
        setApplied({ ...filters });
        setPage(1);
    };
    const reset = () => {
        setFilters(emptyFilters);
        setApplied(emptyFilters);
        setPage(1);
    };

    return (
        <div className="page logs-page">
            <div className="page-header">
                <div>
                    <h1>{t('logs.title')}</h1>
                </div>
                <div className="segmented">
                    <button type="button" className={view === 'table' ? 'active' : ''} onClick={() => setView('table')}>
                        <LayoutList size={13} /> Table
                    </button>
                    <button
                        type="button"
                        className={view === 'timeline' ? 'active' : ''}
                        onClick={() => setView('timeline')}
                    >
                        <ListTree size={13} /> Timeline
                    </button>
                </div>
            </div>
            <section className="panel filter-panel">
                <div className="filter-grid">
                    <label className="field">
                        <span>{t('logs.col.date')}</span>
                        <div className="date-range">
                            <input
                                className="input"
                                type="date"
                                value={filters.start}
                                onChange={(e) => update('start', e.target.value)}
                            />
                            <span className="muted">~</span>
                            <input
                                className="input"
                                type="date"
                                value={filters.end}
                                onChange={(e) => update('end', e.target.value)}
                            />
                        </div>
                    </label>
                    <label className="field">
                        <span>{t('logs.class')}</span>
                        <select
                            className="input"
                            value={filters.classId}
                            onChange={(e) => update('classId', e.target.value)}
                        >
                            <option value="">{t('logs.all')}</option>
                            {classes.map((cls) => (
                                <option key={cls._id} value={cls._id}>
                                    {cls.name}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="field">
                        <span>{t('logs.project')}</span>
                        <select
                            className="input"
                            value={filters.projectId}
                            onChange={(e) => update('projectId', e.target.value)}
                        >
                            <option value="">{t('logs.all')}</option>
                            {(projectsQuery.data ?? []).map((p: Project) => (
                                <option key={p._id} value={p._id}>
                                    {p.name}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="field">
                        <span>{t('logs.tags')}</span>
                        <input
                            className="input"
                            list="ltt-tags"
                            value={filters.tags}
                            placeholder={t('logs.tags')}
                            onChange={(e) => update('tags', e.target.value)}
                        />
                        <datalist id="ltt-tags">
                            {(tagsQuery.data ?? []).map((tag) => (
                                <option key={tag._id} value={tag.name} />
                            ))}
                        </datalist>
                    </label>
                </div>
                <div className="filter-actions">
                    <button type="button" className="btn btn-primary" onClick={apply}>
                        <Search size={14} /> {t('logs.search')}
                    </button>
                    <button type="button" className="btn btn-ghost" onClick={reset}>
                        <Filter size={14} /> {t('logs.all')}
                    </button>
                </div>
            </section>

            <section className="panel">
                <div className="panel-header">
                    <h2>
                        {t('logs.col.date')} · {heatYear}
                    </h2>
                    <span className="muted">
                        {total} {t('reports.logs')}
                    </span>
                </div>
                {heatQuery.isLoading ? (
                    <LoadingState label={t('common.loading')} />
                ) : (heatQuery.data ?? []).length ? (
                    <EChart option={heatOption} height={220} />
                ) : (
                    <EmptyState>{t('calendar.empty')}</EmptyState>
                )}
            </section>

            <section className="panel logs-result-panel">
                {logsQuery.isLoading ? (
                    <LoadingState label={t('common.loading')} />
                ) : logsQuery.isError ? (
                    <ErrorState
                        message={t('common.error')}
                        retryLabel={t('common.retry')}
                        onRetry={() => logsQuery.refetch()}
                    />
                ) : !logsQuery.data?.length ? (
                    <EmptyState>{applied === emptyFilters ? t('logs.emptyHint') : t('logs.empty')}</EmptyState>
                ) : view === 'table' ? (
                    <LogsTable logs={logsQuery.data} classMap={classMap} />
                ) : (
                    <LogsTimeline logs={logsQuery.data} classMap={classMap} />
                )}
                <div className="pagination">
                    <button
                        type="button"
                        className="btn btn-sm"
                        disabled={page <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                        <ChevronLeft size={14} />
                    </button>
                    <span className="muted">
                        {page} / {totalPages} · {total}
                    </span>
                    <button
                        type="button"
                        className="btn btn-sm"
                        disabled={page >= totalPages}
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    >
                        <ChevronRight size={14} />
                    </button>
                </div>
            </section>
        </div>
    );
}

function LogsTable({
    logs,
    classMap
}: {
    logs: Log[];
    classMap: Map<string, { _id: string; name: string; color?: string }>;
}) {
    const t = useT();
    return (
        <div className="table-wrap">
            <table className="data-table">
                <thead>
                    <tr>
                        <th>{t('logs.col.date')}</th>
                        <th>{t('logs.col.class')}</th>
                        <th>{t('logs.col.start')}</th>
                        <th>{t('logs.col.end')}</th>
                        <th>{t('logs.col.length')}</th>
                        <th>{t('logs.col.project')}</th>
                        <th>{t('logs.col.task')}</th>
                        <th>{t('logs.col.content')}</th>
                    </tr>
                </thead>
                <tbody>
                    {logs.map((log) => {
                        const project = log.project && typeof log.project === 'object' ? log.project : null;
                        const task = log.task && typeof log.task === 'object' ? log.task : null;
                        return (
                            <tr key={log._id}>
                                <td className="nowrap">{dayjs(log.start).format('YYYY-MM-DD')}</td>
                                <td>
                                    <div className="row-badges">
                                        {log.classes?.map((clsId) => {
                                            const cls = classMap.get(clsId);
                                            return (
                                                <span
                                                    key={clsId}
                                                    className="badge"
                                                    style={{
                                                        background: `${cls?.color || '#6366f1'}1a`,
                                                        color: cls?.color || '#6366f1'
                                                    }}
                                                >
                                                    {cls?.name || clsId}
                                                </span>
                                            );
                                        })}
                                    </div>
                                </td>
                                <td className="nowrap">{dayjs(log.start).format('HH:mm')}</td>
                                <td className="nowrap">{log.end ? dayjs(log.end).format('HH:mm') : '-'}</td>
                                <td className="nowrap">{formatDuration(log.len)}</td>
                                <td>{project?.name || '-'}</td>
                                <td>{task?.name || '-'}</td>
                                <td>
                                    <div className="log-content-cell">{(log.content || '').trim() || '-'}</div>
                                    {log.tags?.length ? (
                                        <div className="row-badges">
                                            {log.tags.map((tag) => (
                                                <span key={tag} className="chip chip-soft">
                                                    {tag}
                                                </span>
                                            ))}
                                        </div>
                                    ) : null}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

function LogsTimeline({ logs, classMap }: { logs: Log[]; classMap: Map<string, ClassLike> }) {
    return (
        <div className="logs-timeline">
            {logs.map((log) => {
                const resolved = resolveLogIcon(log, classMap);
                const cls = log.classes?.[0] ? classMap.get(log.classes[0]) : undefined;
                const color = resolved.color || cls?.color || '#6366f1';
                const project = log.project && typeof log.project === 'object' ? log.project : null;
                const task = log.task && typeof log.task === 'object' ? log.task : null;
                const content = (log.content || '').trim();
                return (
                    <div key={log._id} className="logs-timeline-row">
                        <div className="logs-timeline-time">
                            <span className="timeline-date">{dayjs(log.start).format('YYYY-MM-DD')}</span>
                            <span className="timeline-hour">{dayjs(log.start).format('HH:mm')}</span>
                        </div>
                        <span className="logs-timeline-dot" style={{ background: color }}>
                            <resolved.Icon size={12} color="#fff" strokeWidth={2.2} />
                        </span>
                        <div className="timeline-card">
                            <div className="timeline-card-head">
                                <span className="timeline-title">
                                    {[project?.name, task?.name].filter(Boolean).join(' · ') || log.origin}
                                </span>
                                {log.classes?.map((clsId) => {
                                    const c = classMap.get(clsId);
                                    return (
                                        <span
                                            key={clsId}
                                            className="badge"
                                            style={{ background: `${c?.color || color}1a`, color: c?.color || color }}
                                        >
                                            {c?.name || clsId}
                                        </span>
                                    );
                                })}
                            </div>
                            {content ? <div className="timeline-content">{content}</div> : null}
                            {log.tags?.length ? (
                                <div className="timeline-tags">
                                    {log.tags.map((tag) => (
                                        <span key={tag} className="chip chip-soft">
                                            {tag}
                                        </span>
                                    ))}
                                </div>
                            ) : null}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
