import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import dayjs, { type Dayjs } from 'dayjs';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { fetchLogs } from '../api/client';
import { useAppStore } from '../stores/appStore';
import { useT } from '../i18n/useT';
import { ErrorState, LoadingState } from '../components/ui/StateViews';
import { formatDuration } from '../utils/format';

interface DaySummary {
    totalTime: number;
    classes: string[];
    count: number;
}

const WEEKDAYS_ZH = ['一', '二', '三', '四', '五', '六', '日'];
const WEEKDAYS_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function Calendar() {
    const t = useT();
    const navigate = useNavigate();
    const classes = useAppStore((s) => s.classes);
    const language = useAppStore((s) => s.language);
    const [month, setMonth] = useState<Dayjs>(() => dayjs().startOf('month'));

    const start = month.startOf('month').toISOString();
    const end = month.endOf('month').toISOString();
    const logsQuery = useQuery({
        queryKey: ['calendar-logs', start, end],
        queryFn: () =>
            fetchLogs({
                start,
                end,
                populate: false,
                sort: 'start:1',
                limit: 1000
            })
    });

    const classMap = useMemo(() => new Map(classes.map((c) => [c._id, c])), [classes]);
    const summaries = useMemo(() => {
        const map = new Map<string, DaySummary>();
        for (const log of logsQuery.data ?? []) {
            if (log.len <= 0) continue;
            const key = dayjs(log.start).format('YYYY-MM-DD');
            const current = map.get(key) ?? { totalTime: 0, classes: [], count: 0 };
            current.totalTime += log.len;
            current.count += 1;
            for (const cls of log.classes ?? []) {
                if (!current.classes.includes(cls)) current.classes.push(cls);
            }
            map.set(key, current);
        }
        return map;
    }, [logsQuery.data]);

    const firstDay = month.startOf('month');
    const daysInMonth = month.daysInMonth();
    const startOffset = (firstDay.day() + 6) % 7;
    const cells: Array<Dayjs | null> = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(firstDay.date(d));
    while (cells.length % 7 !== 0) cells.push(null);
    const today = dayjs().format('YYYY-MM-DD');
    const weekdays = language === 'zh' ? WEEKDAYS_ZH : WEEKDAYS_EN;
    const monthTotal = Array.from(summaries.values()).reduce((sum, s) => sum + s.totalTime, 0);

    return (
        <div className="page calendar-page">
            <div className="page-header">
                <div>
                    <h1>{t('calendar.title')}</h1>
                    <p className="muted">
                        {month.format('YYYY-MM')} · {t('calendar.totalTime')}: {formatDuration(monthTotal)}
                    </p>
                </div>
                <div className="header-actions">
                    <button
                        type="button"
                        className="icon-btn"
                        title={t('calendar.prev')}
                        onClick={() => setMonth((m) => m.subtract(1, 'month').startOf('month'))}
                    >
                        <ChevronLeft size={16} />
                    </button>
                    <input
                        className="input month-input"
                        type="month"
                        value={month.format('YYYY-MM')}
                        onChange={(e) => e.target.value && setMonth(dayjs(`${e.target.value}-01`).startOf('month'))}
                    />
                    <button
                        type="button"
                        className="icon-btn"
                        title={t('calendar.next')}
                        onClick={() => setMonth((m) => m.add(1, 'month').startOf('month'))}
                    >
                        <ChevronRight size={16} />
                    </button>
                    <button type="button" className="btn" onClick={() => setMonth(dayjs().startOf('month'))}>
                        {t('calendar.today')}
                    </button>
                </div>
            </div>
            <section className="panel calendar-panel">
                {logsQuery.isLoading ? (
                    <LoadingState label={t('common.loading')} />
                ) : logsQuery.isError ? (
                    <ErrorState
                        message={t('common.error')}
                        retryLabel={t('common.retry')}
                        onRetry={() => logsQuery.refetch()}
                    />
                ) : (
                    <>
                        <div className="calendar-weekdays">
                            {weekdays.map((w) => (
                                <div key={w} className="calendar-weekday">
                                    {w}
                                </div>
                            ))}
                        </div>
                        <div className="calendar-grid">
                            {cells.map((day, index) => {
                                if (!day)
                                    return <div key={`empty-${index}`} className="calendar-cell calendar-cell-empty" />;
                                const key = day.format('YYYY-MM-DD');
                                const summary = summaries.get(key);
                                return (
                                    <button
                                        type="button"
                                        key={key}
                                        className={
                                            'calendar-cell' +
                                            (key === today ? ' calendar-cell-today' : '') +
                                            (summary ? ' has-logs' : '')
                                        }
                                        onClick={() => navigate(`/logEditor/${key}`)}
                                    >
                                        <span className="calendar-day">{day.date()}</span>
                                        {summary ? (
                                            <>
                                                <span className="calendar-duration">
                                                    {formatDuration(summary.totalTime)}
                                                </span>
                                                <span className="calendar-dots">
                                                    {summary.classes.slice(0, 4).map((clsId) => (
                                                        <span
                                                            key={clsId}
                                                            className="calendar-dot"
                                                            style={{
                                                                background: classMap.get(clsId)?.color || '#6366f1'
                                                            }}
                                                            title={classMap.get(clsId)?.name || clsId}
                                                        />
                                                    ))}
                                                    {summary.classes.length > 4 ? (
                                                        <span className="calendar-more">
                                                            +{summary.classes.length - 4}
                                                        </span>
                                                    ) : null}
                                                </span>
                                            </>
                                        ) : null}
                                    </button>
                                );
                            })}
                        </div>
                        {summaries.size === 0 ? (
                            <div className="calendar-empty muted">{t('calendar.empty')}</div>
                        ) : null}
                    </>
                )}
            </section>
        </div>
    );
}
