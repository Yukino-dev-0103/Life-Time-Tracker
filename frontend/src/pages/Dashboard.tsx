import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import type { EChartsCoreOption } from 'echarts/core';
import { ArrowDownRight, ArrowUpRight, Minus, Target } from 'lucide-react';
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
import { resolveLogIcon, type ClassLike } from '../utils/classIcon';
import { getHolidayOn, getUpcomingHolidays } from '../utils/holidays';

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
        <section className="panel goals-panel">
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
            <ProgressRing percent={progress} size={54} />
            <div className="goal-item-body">
                <div className="goal-item-name">
                    <Target size={15} /> {goal.name}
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
                left: 24,
                right: 4,
                cellSize: ['auto', 19],
                range: String(year),
                splitLine: { show: false },
                itemStyle: { color: '#fff', borderWidth: 2, borderColor: '#f1f5f9' },
                dayLabel: { firstDay: 1, fontSize: 10.5, color: '#94a3b8', margin: 6 },
                monthLabel: {
                    fontSize: 10.5,
                    color: '#64748b',
                    margin: 9,
                    // Narrow dashboard cards: show every other month so labels never collide.
                    formatter: (params: { M: number; nameMap: string }) =>
                        params.M % 2 === 1 ? params.nameMap : ''
                },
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

const WEEKDAYS_ZH = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

function clampPercent(value: number): number {
    if (!Number.isFinite(value)) return 0;
    return Math.max(0, Math.min(100, value));
}

function MonthCountdown() {
    const t = useT();
    const language = useAppStore((s) => s.language);
    const [now, setNow] = useState(() => dayjs());

    useEffect(() => {
        const timer = window.setInterval(() => setNow(dayjs()), 30000);
        return () => window.clearInterval(timer);
    }, []);

    const year = now.year();
    const daysInYear = new Date(year, 1, 29).getMonth() === 1 ? 366 : 365;
    const dayOfYear = now.diff(now.startOf('year'), 'day') + 1;
    const yearLeftDays = daysInYear - dayOfYear;
    const yearPercent = (dayOfYear / daysInYear) * 100;

    const daysInMonth = now.daysInMonth();
    const dayOfMonth = now.date();
    const monthLeftDays = daysInMonth - dayOfMonth;
    const monthPercent = (dayOfMonth / daysInMonth) * 100;

    // Week starts on Monday; today counts as elapsed so the bar matches the remaining days.
    const weekIndex = ((now.day() + 6) % 7) + 1;
    const weekLeftDays = 7 - weekIndex;
    const weekPercent = (weekIndex / 7) * 100;

    const dayPercent = (now.diff(now.startOf('day'), 'millisecond') / 86400000) * 100;
    const remainingMinutes = Math.max(0, Math.ceil(now.endOf('day').diff(now, 'minute')));
    const remainingHours = Math.max(1, Math.ceil(remainingMinutes / 60));
    const dayLeftCount = remainingMinutes >= 60 ? remainingHours : remainingMinutes;
    const dayLeftUnit =
        remainingMinutes >= 60
            ? language === 'zh'
                ? '小时'
                : remainingHours === 1
                  ? 'hour'
                  : 'hours'
            : language === 'zh'
              ? '分钟'
              : remainingMinutes === 1
                ? 'minute'
                : 'minutes';
    const dayLeftText = t('dashboard.dayLeft', { count: dayLeftCount, unit: dayLeftUnit });

    const rows = [
        { key: 'year', label: t('dashboard.yearLeft', { days: yearLeftDays }), percent: yearPercent },
        { key: 'month', label: t('dashboard.monthLeft', { days: monthLeftDays }), percent: monthPercent },
        { key: 'week', label: t('dashboard.weekLeft', { days: weekLeftDays }), percent: weekPercent },
        { key: 'day', label: dayLeftText, percent: dayPercent }
    ];

    const todayStart = now.startOf('day');
    const todayHoliday = getHolidayOn(todayStart);
    const upcoming = getUpcomingHolidays(todayStart, 3);
    const holidayName = (holiday: { nameZh: string; nameEn: string }) =>
        language === 'zh' ? holiday.nameZh : holiday.nameEn;
    const holidayGreeting = (holiday: { greetingZh: string; greetingEn: string }) =>
        language === 'zh' ? holiday.greetingZh : holiday.greetingEn;

    let greeting = '';
    if (todayHoliday) {
        greeting = holidayGreeting(todayHoliday);
    } else if (upcoming.length) {
        const nextHoliday = upcoming[0];
        greeting =
            nextHoliday.daysUntil === 1
                ? t('dashboard.holidayTomorrow', { name: holidayName(nextHoliday) })
                : t('dashboard.untilHoliday', { name: holidayName(nextHoliday), days: nextHoliday.daysUntil });
    }

    const dateTitle =
        language === 'zh'
            ? `${year}年${now.month() + 1}月${now.date()}日 ${WEEKDAYS_ZH[now.day()]}`
            : now.format('MMM D, YYYY · ddd');
    const dateValue = now.format('YYYY-MM-DD');

    const hourAngle = (now.hour() % 12) * 30 + now.minute() * 0.5;
    const minuteAngle = now.minute() * 6;

    return (
        <section className="day-countdown-card">
            <div className="day-countdown-head">{dateTitle}</div>
            <div className="day-countdown-rows">
                {rows.map((row) => {
                    const percent = clampPercent(row.percent);
                    return (
                        <div key={row.key} className="day-countdown-row">
                            <span className="day-countdown-percent">{percent.toFixed(1)}%</span>
                            <div className="day-countdown-main">
                                <div className="day-countdown-label">{row.label}</div>
                                <div className="day-countdown-track">
                                    <div className="day-countdown-fill" style={{ width: `${percent}%` }} />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
            <div className="day-countdown-divider" />
            <div className="day-countdown-footer">
                <div className="day-countdown-footer-text">
                    <div className="day-countdown-today">{t('dashboard.todayIs')}</div>
                    <div className="day-countdown-greeting">{greeting}</div>
                    <div className="day-countdown-date">{dateValue}</div>
                    {upcoming.length ? (
                        <div className="day-countdown-reminders">
                            <span className="day-countdown-reminders-title">{t('dashboard.holidayReminders')}</span>
                            <div className="day-countdown-reminder-list">
                                {upcoming.map((holiday) => (
                                    <span key={holiday.id} className="day-countdown-reminder">
                                        {holidayName(holiday)} ·{' '}
                                        {holiday.daysUntil === 1
                                            ? t('dashboard.holidayTomorrowChip')
                                            : t('dashboard.holidayInDays', { days: holiday.daysUntil })}
                                    </span>
                                ))}
                            </div>
                        </div>
                    ) : null}
                </div>
                <svg className="day-countdown-clock" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
                    <circle cx="60" cy="60" r="50" fill="none" stroke="currentColor" strokeWidth="2" />
                    <circle cx="60" cy="60" r="4" fill="currentColor" />
                    {Array.from({ length: 12 }).map((_, index) => {
                        const angle = index * 30;
                        return (
                            <line
                                key={index}
                                x1="60"
                                y1="14"
                                x2="60"
                                y2={index % 3 === 0 ? 24 : 20}
                                stroke="currentColor"
                                strokeWidth={index % 3 === 0 ? 2.5 : 1.5}
                                transform={`rotate(${angle} 60 60)`}
                            />
                        );
                    })}
                    <line
                        x1="60"
                        y1="60"
                        x2="60"
                        y2="32"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                        transform={`rotate(${hourAngle} 60 60)`}
                    />
                    <line
                        x1="60"
                        y1="60"
                        x2="60"
                        y2="22"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        transform={`rotate(${minuteAngle} 60 60)`}
                    />
                </svg>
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
        const sleepByDate = new Map(
            rows.map((row) => [
                dayjs(row.result.date).format('YYYY-MM-DD'),
                row.result.sleepTime > 0 ? row.result.sleepTime : 0
            ])
        );
        const today = dayjs().startOf('day');
        const days = Array.from({ length: 30 }, (_, index) => today.subtract(30 - index, 'day'));
        const labels = days.map((day) => day.format('MM-DD'));
        const values = days.map((day) => sleepByDate.get(day.format('YYYY-MM-DD')) ?? 0);
        return {
            grid: { left: 44, right: 18, top: 24, bottom: 34 },
            tooltip: {
                trigger: 'axis',
                textStyle: { fontSize: 12 },
                axisPointer: { type: 'line', lineStyle: { color: '#cbd5e1', type: 'dashed' } }
            },
            xAxis: {
                type: 'category',
                data: labels,
                axisLine: { lineStyle: { color: '#cbd5e1' } },
                axisTick: { show: false },
                axisLabel: { fontSize: 11, color: '#64748b', margin: 12, hideOverlap: true }
            },
            yAxis: {
                type: 'value',
                axisLine: { show: false },
                axisTick: { show: false },
                axisLabel: { fontSize: 12, color: '#64748b', margin: 12 },
                splitLine: { lineStyle: { color: '#e2e8f0' } }
            },
            series: [
                {
                    type: 'bar',
                    data: values,
                    barMaxWidth: 14,
                    itemStyle: { color: '#0ea5e9', borderRadius: [5, 5, 0, 0] }
                }
            ]
        };
    }, [rows]);

    return (
        <section className="panel sleep-panel">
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
                <div className="sleep-chart-wrap">
                    <EChart option={option} height="100%" />
                </div>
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

function TimelineItem({ log, classMap, showDate }: { log: Log; classMap: Map<string, ClassLike>; showDate: boolean }) {
    const resolved = resolveLogIcon(log, classMap);
    const primaryClass = log.classes?.[0] ? classMap.get(log.classes[0]) : undefined;
    const color = resolved.color || primaryClass?.color || '#6366f1';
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
                    <resolved.Icon size={13} color="#fff" strokeWidth={2.2} />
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
