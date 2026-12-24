import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import type { EChartsCoreOption } from 'echarts/core';
import {
    ArrowDownRight,
    ArrowUpRight,
    BedDouble,
    Bike,
    BookOpen,
    Briefcase,
    CircleDot,
    Coffee,
    Film,
    Minus,
    Moon,
    Sun,
    Target
} from 'lucide-react';
import {
    fetchGoals,
    fetchLogs,
    fetchLogsAggregate,
    fetchSleepLength,
    fetchTasks,
    type AggregateBucket,
    type Goal,
    type Log,
    type SleepStat,
    type Task
} from '../api/client';
import { useAppStore } from '../stores/appStore';
import { useT } from '../i18n/useT';
import EChart from '../components/ui/EChart';
import Sparkline from '../components/ui/Sparkline';
import ProgressRing from '../components/ui/ProgressRing';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/StateViews';
import { formatDuration, formatPercent, granularityRange, rangeToDate, type DateType } from '../utils/format';

const DATE_TABS: { key: DateType; labelKey: string }[] = [
    { key: 'yesterday', labelKey: 'dashboard.tab.yesterday' },
    { key: 'today', labelKey: 'dashboard.tab.today' },
    { key: 'weekly', labelKey: 'dashboard.tab.weekly' },
    { key: 'last_three_day', labelKey: 'dashboard.tab.lastThreeDay' },
    { key: 'last_seven_day', labelKey: 'dashboard.tab.lastSevenDays' },
    { key: 'monthly', labelKey: 'dashboard.tab.monthly' },
    { key: 'last_month', labelKey: 'dashboard.tab.lastMonth' }
];

const CLASS_PALETTE = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#0ea5e9', '#8b5cf6', '#14b8a6', '#f97316'];

function parseGoalFilter(filter: Goal['filter']): Record<string, string | number | boolean | undefined> {
    try {
        if (filter && typeof filter === 'object') {
            return filter as Record<string, string | number | boolean | undefined>;
        }
        if (typeof filter === 'string' && filter.trim()) {
            return JSON.parse(filter) as Record<string, string | number | boolean | undefined>;
        }
    } catch {
        /* ignore invalid filter */
    }
    return {};
}

export default function Dashboard() {
    const t = useT();
    return (
        <div className="page dashboard-page">
            <div className="page-header">
                <div>
                    <h1>{t('dashboard.title')}</h1>
                    <p className="muted">{t('dashboard.subtitle')}</p>
                </div>
                <EnergyBar />
            </div>
            <ClassBoard />
            <div className="dashboard-grid">
                <div className="dashboard-main">
                    <RecentActivity />
                    <div className="dashboard-two-col">
                        <YesterdayGoals />
                        <ClassDistribution />
                    </div>
                    <div className="dashboard-two-col">
                        <MonthCountdown />
                        <SleepPeriod />
                    </div>
                    <div className="dashboard-three-col">
                        <CalendarHeatmap
                            titleKey="dashboard.sportHeatmap"
                            classes="SPR"
                            emptyKey="dashboard.empty.noSport"
                        />
                        <CalendarHeatmap
                            titleKey="dashboard.meditation"
                            tags="meditation"
                            emptyKey="dashboard.empty.noMeditate"
                        />
                        <CalendarHeatmap
                            titleKey="dashboard.thinking"
                            classes="TK"
                            emptyKey="dashboard.empty.noThink"
                        />
                    </div>
                </div>
                <aside className="dashboard-aside">
                    <ActivityTimeline />
                </aside>
            </div>
        </div>
    );
}

/* ------------------------------ EnergyBar -------------------------------- */

function EnergyBar() {
    const t = useT();
    const settings = useAppStore((s) => s.settings);
    const energy = Math.max(0, Math.min(100, Number(settings?.energy ?? 100)));
    return (
        <div className="energy-bar" title={t('dashboard.energy')}>
            <span className="energy-label">{t('dashboard.energy')}</span>
            <div className="progress-track energy-track-inline">
                <div className="progress-fill" style={{ width: `${energy}%` }} />
            </div>
            <span className="energy-value">{energy}</span>
        </div>
    );
}

/* ------------------------------- Board ---------------------------------- */

function ClassBoard() {
    const t = useT();
    const classes = useAppStore((s) => s.classes);
    const todayStart = dayjs().startOf('day').toISOString();
    const todayEnd = dayjs().endOf('day').toISOString();
    const yesterdayStart = dayjs().subtract(1, 'day').startOf('day').toISOString();
    const yesterdayEnd = dayjs().subtract(1, 'day').endOf('day').toISOString();

    const todayQuery = useQuery({
        queryKey: ['logs-class-sum', todayStart],
        queryFn: () => fetchLogsAggregate({ sum: true, group: 'classes', start: todayStart, end: todayEnd })
    });
    const yesterdayQuery = useQuery({
        queryKey: ['logs-class-sum', yesterdayStart],
        queryFn: () => fetchLogsAggregate({ sum: true, group: 'classes', start: yesterdayStart, end: yesterdayEnd })
    });

    const todayMap = useMemo(() => toBucketMap(todayQuery.data), [todayQuery.data]);
    const yesterdayMap = useMemo(() => toBucketMap(yesterdayQuery.data), [yesterdayQuery.data]);

    if (todayQuery.isLoading && !classes.length) {
        return <LoadingState label={t('common.loading')} />;
    }

    return (
        <div className="class-board">
            {classes.map((cls) => (
                <ClassBoardItem
                    key={cls._id}
                    classId={cls._id}
                    name={cls.name}
                    color={cls.color}
                    current={todayMap.get(cls._id) ?? 0}
                    previous={yesterdayMap.get(cls._id) ?? 0}
                />
            ))}
        </div>
    );
}

function ClassBoardItem({
    classId,
    name,
    current,
    previous
}: {
    classId: string;
    name: string;
    color?: string;
    current: number;
    previous: number;
}) {
    const sparkStart = dayjs().subtract(6, 'day').startOf('day').format('YYYY-MM-DD');
    const sparkEnd = dayjs().endOf('day').format('YYYY-MM-DD');
    const sparkQuery = useQuery({
        queryKey: ['class-sparkline', classId, sparkStart],
        queryFn: () =>
            fetchLogsAggregate({
                sum: true,
                group: 'date',
                classes: classId,
                start: dayjs().subtract(6, 'day').startOf('day').toISOString(),
                end: dayjs().endOf('day').toISOString()
            })
    });
    const values = useMemo(() => fillSparkline(sparkQuery.data, sparkStart), [sparkQuery.data, sparkStart]);
    const delta = previous > 0 ? ((current - previous) / previous) * 100 : 0;
    const deltaClass = delta > 0 ? 'rise' : delta < 0 ? 'down' : 'equal';

    return (
        <div className="class-board-item">
            <div className="class-board-value">{formatDuration(current)}</div>
            <div className="class-board-name">{name}</div>
            <Sparkline values={values} color="#6366f1" />
            <div className={`class-board-delta ${deltaClass}`}>
                {delta > 0 ? (
                    <ArrowUpRight size={12} />
                ) : delta < 0 ? (
                    <ArrowDownRight size={12} />
                ) : (
                    <Minus size={12} />
                )}
                {previous > 0 ? formatPercent(Math.abs(delta)) : '0.0%'}
            </div>
        </div>
    );
}

function toBucketMap(data?: AggregateBucket[]): Map<string, number> {
    const map = new Map<string, number>();
    for (const bucket of data ?? []) {
        if (bucket._id !== null && bucket._id !== undefined) map.set(String(bucket._id), bucket.totalTime ?? 0);
    }
    return map;
}

function fillSparkline(data: AggregateBucket[] | undefined, startDate: string): number[] {
    const map = toBucketMap(data);
    const start = dayjs(startDate);
    return Array.from({ length: 7 }, (_, i) => map.get(start.add(i, 'day').format('YYYY-MM-DD')) ?? 0);
}

/* --------------------------- Recent Activity ----------------------------- */

function RecentActivity() {
    const t = useT();
    const [dateType, setDateType] = useState<DateType>('today');
    const [status, setStatus] = useState<'doing' | 'done'>('doing');
    const range = useMemo(() => rangeToDate(dateType), [dateType]);

    const tasksQuery = useQuery({
        queryKey: ['tasks-recent', dateType, status, range.start, range.end],
        queryFn: () =>
            fetchTasks({
                status,
                start: range.start,
                end: range.end,
                parent: 'null',
                populate: true,
                calculateTimeConsume: true
            })
    });

    return (
        <section className="panel">
            <div className="panel-header">
                <h2>{t('dashboard.recentActivity')}</h2>
            </div>
            <div className="tabs-row">
                <div className="tabs">
                    {DATE_TABS.map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            className={'tab-btn' + (dateType === tab.key ? ' active' : '')}
                            onClick={() => setDateType(tab.key)}
                        >
                            {t(tab.labelKey)}
                        </button>
                    ))}
                </div>
                <div className="segmented">
                    <button
                        type="button"
                        className={status === 'doing' ? 'active' : ''}
                        onClick={() => setStatus('doing')}
                    >
                        {t('dashboard.doing')}
                    </button>
                    <button
                        type="button"
                        className={status === 'done' ? 'active' : ''}
                        onClick={() => setStatus('done')}
                    >
                        {t('dashboard.done')}
                    </button>
                </div>
            </div>
            {tasksQuery.isLoading ? (
                <LoadingState label={t('common.loading')} />
            ) : tasksQuery.isError ? (
                <ErrorState
                    message={t('common.error')}
                    retryLabel={t('common.retry')}
                    onRetry={() => tasksQuery.refetch()}
                />
            ) : !tasksQuery.data?.length ? (
                <EmptyState>{t('dashboard.noTask')}</EmptyState>
            ) : (
                <div className="task-list">
                    {tasksQuery.data.map((task) => (
                        <TaskRow key={task._id} task={task} />
                    ))}
                </div>
            )}
        </section>
    );
}

function TaskRow({ task }: { task: Task }) {
    const t = useT();
    const progress = Math.max(0, Math.min(100, task.progress ?? 0));
    const totalTime = task.totalTime ?? 0;
    const active = task.lastActiveTime ? dayjs(task.lastActiveTime).format('YYYY-MM-DD HH:mm') : '-';
    return (
        <div className="task-row">
            <div className="task-row-main">
                <div className="task-row-title">{task.name}</div>
                <div className="task-row-meta">
                    {task.tags?.length
                        ? task.tags.map((tag) => (
                              <span className="chip" key={tag}>
                                  {tag}
                              </span>
                          ))
                        : null}
                    {task.createTime ? (
                        <span className="muted">{dayjs(task.createTime).format('YYYY-MM-DD')}</span>
                    ) : null}
                    <span className="muted">
                        {t('dashboard.spent', { time: formatDuration(totalTime) })} · {active}
                    </span>
                </div>
            </div>
            <div className="task-row-progress">
                <div className="progress-track">
                    <div
                        className={'progress-fill' + (progress >= 100 ? ' done' : '')}
                        style={{ width: `${progress}%` }}
                    />
                </div>
                <span className="progress-label">{progress >= 0 ? `${progress}%` : '-'}</span>
            </div>
        </div>
    );
}

/* ---------------------------- Yesterday Goals ---------------------------- */

function YesterdayGoals() {
    const t = useT();
    const goalsQuery = useQuery({ queryKey: ['goals'], queryFn: fetchGoals });
    return (
        <section className="panel">
            <div className="panel-header">
                <h2>{t('dashboard.yesterdayGoal')}</h2>
            </div>
            {goalsQuery.isLoading ? (
                <LoadingState label={t('common.loading')} />
            ) : goalsQuery.isError ? (
                <ErrorState
                    message={t('common.error')}
                    retryLabel={t('common.retry')}
                    onRetry={() => goalsQuery.refetch()}
                />
            ) : !goalsQuery.data?.length ? (
                <EmptyState>{t('dashboard.noGoals')}</EmptyState>
            ) : (
                <div className="goal-list">
                    {goalsQuery.data.map((goal) => (
                        <GoalProgressItem key={goal._id} goal={goal} />
                    ))}
                </div>
            )}
        </section>
    );
}

function GoalProgressItem({ goal }: { goal: Goal }) {
    const t = useT();
    const yesterday = dayjs().subtract(1, 'day');
    const filter = parseGoalFilter(goal.filter);
    const period = useMemo(() => granularityRange(goal.granularity), [goal.granularity]);
    const dayQuery = useQuery({
        queryKey: ['goal-day-time', goal._id, yesterday.format('YYYY-MM-DD')],
        queryFn: () =>
            fetchLogsAggregate({
                sum: true,
                ...filter,
                start: yesterday.startOf('day').toISOString(),
                end: yesterday.endOf('day').toISOString()
            })
    });
    const periodQuery = useQuery({
        queryKey: ['goal-period-time', goal._id, period.start, period.end],
        queryFn: () =>
            fetchLogsAggregate({
                sum: true,
                ...filter,
                start: period.start,
                end: period.end
            })
    });
    const dayTime = dayQuery.data?.[0]?.totalTime ?? 0;
    const periodTime = periodQuery.data?.[0]?.totalTime ?? 0;
    const oneDayTime = (goal.estimatedTime || 0) / period.diff;
    const progress = oneDayTime > 0 ? (dayTime / oneDayTime) * 100 : 0;
    const periodProgress = goal.estimatedTime > 0 ? (periodTime / goal.estimatedTime) * 100 : 0;

    return (
        <div className="goal-item">
            <ProgressRing percent={progress} size={46} />
            <div className="goal-item-body">
                <div className="goal-item-name">
                    <Target size={14} /> {goal.name}
                </div>
                <div className="goal-item-meta">
                    {t('dashboard.yesterday')}: {formatDuration(dayTime)} / {formatDuration(oneDayTime)}
                </div>
                <div className="goal-item-meta muted">
                    {t('dashboard.progress')}: {formatPercent(periodProgress)} · {formatDuration(periodTime)}
                </div>
            </div>
        </div>
    );
}

/* -------------------------- Class Distribution --------------------------- */

function ClassDistribution() {
    const t = useT();
    const classes = useAppStore((s) => s.classes);
    const query = useQuery({
        queryKey: ['logs-class-distribution'],
        queryFn: () => fetchLogsAggregate({ sum: true, group: 'classes' })
    });
    const classesMap = useMemo(() => new Map(classes.map((c) => [c._id, c])), [classes]);
    const rows = query.data ?? [];
    const option = useMemo<EChartsCoreOption>(() => {
        const data = rows.map((row, index) => {
            const cls = classesMap.get(String(row._id));
            return {
                name: cls?.name ?? String(row._id),
                value: row.totalTime,
                itemStyle: { color: cls?.color || CLASS_PALETTE[index % CLASS_PALETTE.length] }
            };
        });
        return {
            tooltip: { trigger: 'item', formatter: '{b}: {c} min ({d}%)' },
            legend: {
                type: 'scroll',
                bottom: 0,
                icon: 'circle',
                itemWidth: 8,
                itemHeight: 8,
                textStyle: { fontSize: 11 }
            },
            series: [
                {
                    type: 'pie',
                    radius: ['48%', '72%'],
                    center: ['50%', '44%'],
                    avoidLabelOverlap: true,
                    itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
                    label: { show: false },
                    data
                }
            ]
        };
    }, [rows, classesMap]);

    return (
        <section className="panel">
            <div className="panel-header">
                <h2>{t('dashboard.classDistribution')}</h2>
            </div>
            {query.isLoading ? (
                <LoadingState label={t('common.loading')} />
            ) : query.isError ? (
                <ErrorState
                    message={t('common.error')}
                    retryLabel={t('common.retry')}
                    onRetry={() => query.refetch()}
                />
            ) : rows.length === 0 ? (
                <EmptyState>{t('common.noData')}</EmptyState>
            ) : (
                <EChart option={option} height={240} />
            )}
        </section>
    );
}

/* ---------------------------- Calendar Heatmap --------------------------- */

function CalendarHeatmap({
    titleKey,
    classes,
    tags,
    emptyKey
}: {
    titleKey: string;
    classes?: string;
    tags?: string;
    emptyKey: string;
}) {
    const t = useT();
    const year = dayjs().year();
    const start = dayjs().startOf('year').toISOString();
    const end = dayjs().endOf('year').toISOString();
    const query = useQuery({
        queryKey: ['calendar-heatmap', classes, tags, year],
        queryFn: () =>
            fetchLogsAggregate({
                sum: true,
                group: 'date.day',
                start,
                end,
                classes,
                tags
            })
    });
    const rows = query.data ?? [];
    const option = useMemo<EChartsCoreOption>(() => {
        const data = rows.map((row) => [String(row._id), row.totalTime]);
        const max = Math.max(1, ...rows.map((r) => r.totalTime || 0));
        return {
            tooltip: {
                formatter: (p: { value?: [string, number] }) => (p.value ? `${p.value[0]}: ${p.value[1]} min` : '')
            },
            visualMap: {
                min: 0,
                max,
                orient: 'horizontal',
                left: 'center',
                bottom: 0,
                itemWidth: 10,
                itemHeight: 90,
                textStyle: { fontSize: 10 },
                inRange: { color: ['#eef2ff', '#c7d2fe', '#818cf8', '#4f46e5'] }
            },
            calendar: {
                top: 28,
                left: 36,
                right: 12,
                cellSize: ['auto', 13],
                range: String(year),
                splitLine: { show: false },
                itemStyle: { color: '#fff', borderWidth: 2, borderColor: '#f1f5f9' },
                dayLabel: { firstDay: 1, fontSize: 9, color: '#94a3b8' },
                monthLabel: { fontSize: 10, color: '#64748b' },
                yearLabel: { show: false }
            },
            series: [
                {
                    type: 'heatmap',
                    coordinateSystem: 'calendar',
                    data
                }
            ]
        };
    }, [rows, year]);

    return (
        <section className="panel heatmap-panel">
            <div className="panel-header">
                <h2>{t(titleKey)}</h2>
            </div>
            {query.isLoading ? (
                <LoadingState label={t('common.loading')} />
            ) : query.isError ? (
                <ErrorState
                    message={t('common.error')}
                    retryLabel={t('common.retry')}
                    onRetry={() => query.refetch()}
                />
            ) : rows.length === 0 ? (
                <EmptyState>{t(emptyKey)}</EmptyState>
            ) : (
                <EChart option={option} height={210} />
            )}
        </section>
    );
}

/* ----------------------------- Month Countdown --------------------------- */

function MonthCountdown() {
    const t = useT();
    const settings = useAppStore((s) => s.settings);
    const birthday = settings?.birthday || '2014-08-01';
    const lifeYears = 70;
    const birth = dayjs(birthday);
    const now = dayjs();
    const totalMonths = lifeYears * 12;
    const livedMonths = Math.max(0, Math.min(totalMonths, now.diff(birth, 'month')));
    const percent = (livedMonths / totalMonths) * 100;

    return (
        <section className="panel">
            <div className="panel-header">
                <h2>{t('dashboard.monthCountdown')}</h2>
            </div>
            <div className="countdown">
                <ProgressRing
                    percent={percent}
                    size={72}
                    stroke={7}
                    color="#6366f1"
                    label={`${Math.floor(livedMonths / 12)}y`}
                />
                <div className="countdown-body">
                    <div className="countdown-text">
                        {t('dashboard.monthCountdownText', {
                            total: totalMonths,
                            lived: livedMonths,
                            percent: percent.toFixed(1)
                        })}
                    </div>
                    <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${percent}%` }} />
                    </div>
                </div>
            </div>
        </section>
    );
}

/* ------------------------------- Sleep Period ---------------------------- */

function SleepPeriod() {
    const t = useT();
    const start = dayjs().subtract(30, 'day').startOf('day').toISOString();
    const end = dayjs().subtract(1, 'day').endOf('day').toISOString();
    const query = useQuery({
        queryKey: ['sleep-length', start, end],
        queryFn: () => fetchSleepLength({ start, end })
    });
    const rows: SleepStat[] = Array.isArray(query.data) ? query.data : [];
    const option = useMemo<EChartsCoreOption>(() => {
        const data = rows.map((row) => [
            dayjs(row.result.date).format('MM-DD'),
            row.result.sleepTime > 0 ? row.result.sleepTime : 0
        ]);
        return {
            grid: { left: 35, right: 12, top: 16, bottom: 24 },
            tooltip: { trigger: 'axis' },
            xAxis: { type: 'category', data: data.map((d) => d[0]), axisLabel: { fontSize: 10, color: '#94a3b8' } },
            yAxis: {
                type: 'value',
                axisLabel: { fontSize: 10, color: '#94a3b8' },
                splitLine: { lineStyle: { color: '#eef2f7' } }
            },
            series: [
                {
                    type: 'bar',
                    data: data.map((d) => d[1]),
                    barMaxWidth: 12,
                    itemStyle: { color: '#0ea5e9', borderRadius: [4, 4, 0, 0] }
                }
            ]
        };
    }, [rows]);

    return (
        <section className="panel">
            <div className="panel-header">
                <h2>{t('dashboard.sleepTitle')}</h2>
            </div>
            {query.isLoading ? (
                <LoadingState label={t('common.loading')} />
            ) : query.isError ? (
                <ErrorState
                    message={t('common.error')}
                    retryLabel={t('common.retry')}
                    onRetry={() => query.refetch()}
                />
            ) : rows.length === 0 ? (
                <EmptyState>{t('dashboard.sleepEmpty')}</EmptyState>
            ) : (
                <EChart option={option} height={200} />
            )}
        </section>
    );
}

/* ---------------------------- Activity Timeline -------------------------- */

function ActivityTimeline() {
    const t = useT();
    const classes = useAppStore((s) => s.classes);
    const query = useQuery({
        queryKey: ['logs-timeline'],
        queryFn: () => fetchLogs({ skip: 0, limit: 10, populate: true, sort: 'start:-1' })
    });
    const classMap = useMemo(() => new Map(classes.map((c) => [c._id, c])), [classes]);
    const logs = query.data ?? [];

    return (
        <section className="panel timeline-panel">
            <div className="panel-header">
                <h2>{t('dashboard.activityTimeline')}</h2>
            </div>
            {query.isLoading ? (
                <LoadingState label={t('common.loading')} />
            ) : query.isError ? (
                <ErrorState
                    message={t('common.error')}
                    retryLabel={t('common.retry')}
                    onRetry={() => query.refetch()}
                />
            ) : logs.length === 0 ? (
                <EmptyState>{t('dashboard.logEmpty')}</EmptyState>
            ) : (
                <div className="timeline">
                    {logs.map((log, index) => (
                        <TimelineItem
                            key={log._id}
                            log={log}
                            classMap={classMap}
                            showDate={
                                index === 0 ||
                                dayjs(log.start).format('YYYY-MM-DD') !==
                                    dayjs(logs[index - 1].start).format('YYYY-MM-DD')
                            }
                        />
                    ))}
                </div>
            )}
        </section>
    );
}

function timelineIcon(clsId?: string, signs?: string[]) {
    if (signs?.includes('wake')) return Sun;
    if (signs?.includes('sleep')) return Moon;
    switch (clsId) {
        case 'SPR':
            return Bike;
        case 'WK':
            return Briefcase;
        case 'STU':
            return BookOpen;
        case 'NT':
            return Coffee;
        case 'ENT':
            return Film;
        case 'BRK':
            return BedDouble;
        default:
            return CircleDot;
    }
}

function TimelineItem({
    log,
    classMap,
    showDate
}: {
    log: Log;
    classMap: Map<string, { _id: string; name: string; color?: string }>;
    showDate: boolean;
}) {
    const primaryClass = log.classes?.[0] ? classMap.get(log.classes[0]) : undefined;
    const color = primaryClass?.color || '#6366f1';
    const project = log.project && typeof log.project === 'object' ? log.project : null;
    const task = log.task && typeof log.task === 'object' ? log.task : null;
    const version = log.version && typeof log.version === 'object' ? log.version : null;
    const dateStr = dayjs(log.start).format('YYYY-MM-DD');
    const timeStr = dayjs(log.start).format('HH:mm');
    const content = (log.content || '').trim();

    return (
        <div className="timeline-item">
            <div className="timeline-time">
                {showDate ? <span className="timeline-date">{dateStr}</span> : null}
                <span className="timeline-hour">{timeStr}</span>
            </div>
            <div className="timeline-rail">
                <span className="timeline-dot" style={{ background: color }}>
                    {(() => {
                        const Icon = timelineIcon(log.classes?.[0], log.signs);
                        return <Icon size={13} color="#fff" strokeWidth={2.2} />;
                    })()}
                </span>
            </div>
            <div className="timeline-card">
                <div className="timeline-card-head">
                    <span className="timeline-title">
                        {[project?.name, version?.name, task?.name].filter(Boolean).join(' · ') ||
                            primaryClass?.name ||
                            log.origin}
                    </span>
                    {log.classes?.map((clsId) => {
                        const cls = classMap.get(clsId);
                        return (
                            <span
                                key={clsId}
                                className="badge"
                                style={{ background: `${cls?.color || color}1a`, color: cls?.color || color }}
                            >
                                {cls?.name || clsId}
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
}
