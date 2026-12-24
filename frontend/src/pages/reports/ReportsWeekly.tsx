import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { fetchLogsAggregate } from '../../api/client';
import { useAppStore } from '../../stores/appStore';
import { useT } from '../../i18n/useT';
import EChart from '../../components/ui/EChart';
import { ReportPanel, bucketLabel, makeBarOption, makePieOption } from './common';

export default function ReportsWeekly() {
    const t = useT();
    const classes = useAppStore((s) => s.classes);
    const [anchor, setAnchor] = useState(() => dayjs().format('YYYY-MM-DD'));
    const start = dayjs(anchor).startOf('week');
    const end = dayjs(anchor).endOf('week');
    const startIso = start.toISOString();
    const endIso = end.toISOString();
    const classMap = useMemo(() => new Map(classes.map((c) => [c._id, c])), [classes]);

    const dailyQuery = useQuery({
        queryKey: ['report-weekly-daily', startIso, endIso],
        queryFn: () => fetchLogsAggregate({ sum: true, group: 'date.day', start: startIso, end: endIso })
    });
    const classQuery = useQuery({
        queryKey: ['report-weekly-class', startIso, endIso],
        queryFn: () => fetchLogsAggregate({ sum: true, group: 'classes', start: startIso, end: endIso })
    });

    const dailyRows = dailyQuery.data ?? [];
    const dailyOption = useMemo(() => {
        const map = new Map(dailyRows.map((r) => [String(r._id), r.totalTime]));
        const labels: string[] = [];
        const values: number[] = [];
        for (let i = 0; i < 7; i++) {
            const d = start.add(i, 'day');
            labels.push(d.format('MM-DD'));
            values.push(map.get(d.format('YYYY-MM-DD')) ?? 0);
        }
        return makeBarOption(labels.map((name, i) => ({ name, value: values[i] })));
    }, [dailyRows, start]);
    const classOption = useMemo(
        () =>
            makePieOption(
                (classQuery.data ?? []).map((r) => ({
                    name: bucketLabel(r._id, classMap),
                    value: r.totalTime,
                    color: classMap.get(String(r._id))?.color
                }))
            ),
        [classQuery.data, classMap]
    );

    return (
        <div className="reports-content">
            <div className="reports-toolbar">
                <div className="header-actions">
                    <input
                        className="input date-input"
                        type="date"
                        value={anchor}
                        onChange={(e) => setAnchor(e.target.value)}
                    />
                    <span className="muted">
                        {start.format('YYYY-MM-DD')} ~ {end.format('YYYY-MM-DD')}
                    </span>
                </div>
            </div>
            <div className="report-grid two">
                <ReportPanel
                    title={t('reports.dailyTotal')}
                    loading={dailyQuery.isLoading}
                    error={dailyQuery.error}
                    empty={!dailyRows.length}
                    onRetry={() => dailyQuery.refetch()}
                >
                    <EChart option={dailyOption} height={280} />
                </ReportPanel>
                <ReportPanel
                    title={t('reports.classTime')}
                    loading={classQuery.isLoading}
                    error={classQuery.error}
                    empty={!classQuery.data?.length}
                    onRetry={() => classQuery.refetch()}
                >
                    <EChart option={classOption} height={280} />
                </ReportPanel>
            </div>
        </div>
    );
}
