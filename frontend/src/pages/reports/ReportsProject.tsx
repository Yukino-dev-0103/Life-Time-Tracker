import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { fetchLogsAggregate } from '../../api/client';
import { useT } from '../../i18n/useT';
import EChart from '../../components/ui/EChart';
import { formatDuration } from '../../utils/format';
import { RangeControls, ReportPanel, bucketLabel, makeBarOption, makePieOption } from './common';

export default function ReportsProject() {
    const t = useT();
    const [start, setStart] = useState(() => dayjs().startOf('month').format('YYYY-MM-DD'));
    const [end, setEnd] = useState(() => dayjs().endOf('month').format('YYYY-MM-DD'));
    const startIso = dayjs(start).startOf('day').toISOString();
    const endIso = dayjs(end).endOf('day').toISOString();
    const query = useQuery({
        queryKey: ['report-projects', startIso, endIso],
        queryFn: () => fetchLogsAggregate({ sum: true, group: 'project', start: startIso, end: endIso })
    });
    const rows = useMemo(
        () =>
            (query.data ?? [])
                .filter((r) => r._id !== null && r._id !== undefined)
                .map((r) => ({ name: bucketLabel(r._id), value: r.totalTime }))
                .sort((a, b) => b.value - a.value),
        [query.data]
    );
    const barOption = useMemo(() => makeBarOption(rows.slice(0, 15), true), [rows]);
    const pieOption = useMemo(() => makePieOption(rows.slice(0, 10)), [rows]);

    return (
        <div className="reports-content">
            <div className="reports-toolbar">
                <RangeControls start={start} end={end} onStart={setStart} onEnd={setEnd} />
            </div>
            <div className="report-grid two">
                <ReportPanel
                    title={t('reports.topProjects')}
                    loading={query.isLoading}
                    error={query.error}
                    empty={!rows.length}
                    onRetry={() => query.refetch()}
                >
                    <EChart option={barOption} height={320} />
                </ReportPanel>
                <ReportPanel
                    title={t('reports.projectTime')}
                    loading={query.isLoading}
                    error={query.error}
                    empty={!rows.length}
                    onRetry={() => query.refetch()}
                >
                    <EChart option={pieOption} height={320} />
                </ReportPanel>
            </div>
            {rows.length ? (
                <section className="panel">
                    <div className="panel-header">
                        <h2>{t('reports.projectTime')}</h2>
                    </div>
                    <div className="routine-list">
                        {rows.map((row) => (
                            <div key={row.name} className="routine-row">
                                <span className="routine-label">{row.name}</span>
                                <span className="routine-meta">{formatDuration(row.value)}</span>
                            </div>
                        ))}
                    </div>
                </section>
            ) : null}
        </div>
    );
}
