import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { fetchLogsAggregate } from '../../api/client';
import { useT } from '../../i18n/useT';
import EChart from '../../components/ui/EChart';
import { RangeControls, ReportPanel, bucketLabel, makeBarOption } from './common';

export default function ReportsTags() {
    const t = useT();
    const [start, setStart] = useState(() => dayjs().subtract(30, 'day').format('YYYY-MM-DD'));
    const [end, setEnd] = useState(() => dayjs().format('YYYY-MM-DD'));
    const startIso = dayjs(start).startOf('day').toISOString();
    const endIso = dayjs(end).endOf('day').toISOString();
    const query = useQuery({
        queryKey: ['report-tags', startIso, endIso],
        queryFn: () => fetchLogsAggregate({ sum: true, group: 'tags', start: startIso, end: endIso })
    });
    const rows = useMemo(
        () =>
            (query.data ?? [])
                .filter((r) => r._id !== null && r._id !== undefined)
                .map((r) => ({ name: bucketLabel(r._id), value: r.totalTime })),
        [query.data]
    );
    const barOption = useMemo(() => makeBarOption(rows.slice(0, 15), true), [rows]);
    const max = Math.max(1, ...rows.map((r) => r.value));
    const min = Math.min(...rows.map((r) => r.value), max);

    return (
        <div className="reports-content">
            <div className="reports-toolbar">
                <RangeControls start={start} end={end} onStart={setStart} onEnd={setEnd} />
            </div>
            <div className="report-grid two">
                <ReportPanel
                    title={t('reports.topTags')}
                    loading={query.isLoading}
                    error={query.error}
                    empty={!rows.length}
                    onRetry={() => query.refetch()}
                >
                    <EChart option={barOption} height={320} />
                </ReportPanel>
                <ReportPanel
                    title={t('reports.tagCloud')}
                    loading={query.isLoading}
                    error={query.error}
                    empty={!rows.length}
                    onRetry={() => query.refetch()}
                >
                    <div className="tag-cloud">
                        {rows.map((row, index) => {
                            const ratio = max === min ? 0.5 : (row.value - min) / (max - min);
                            return (
                                <span
                                    key={row.name}
                                    className="tag-cloud-item"
                                    style={{
                                        fontSize: 12 + ratio * 16,
                                        opacity: 0.65 + ratio * 0.35,
                                        color: ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#0ea5e9'][index % 5]
                                    }}
                                    title={`${row.value} min`}
                                >
                                    {row.name}
                                </span>
                            );
                        })}
                    </div>
                </ReportPanel>
            </div>
        </div>
    );
}
