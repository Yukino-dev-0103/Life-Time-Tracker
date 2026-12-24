import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import type { EChartsCoreOption } from 'echarts/core';
import { fetchLogsAggregate } from '../../api/client';
import { useAppStore } from '../../stores/appStore';
import { useT } from '../../i18n/useT';
import EChart from '../../components/ui/EChart';
import { ReportPanel, bucketLabel } from './common';

export default function ReportsToday() {
    const t = useT();
    const classes = useAppStore((s) => s.classes);
    const [date, setDate] = useState(() => dayjs().format('YYYY-MM-DD'));
    const prevDate = dayjs(date).subtract(1, 'day').format('YYYY-MM-DD');
    const classMap = useMemo(() => new Map(classes.map((c) => [c._id, c])), [classes]);
    const todayQuery = useQuery({
        queryKey: ['report-today', date],
        queryFn: () => fetchLogsAggregate({ date, sum: true, group: 'classes' })
    });
    const yesterdayQuery = useQuery({
        queryKey: ['report-today', prevDate],
        queryFn: () => fetchLogsAggregate({ date: prevDate, sum: true, group: 'classes' })
    });

    const option = useMemo<EChartsCoreOption>(() => {
        const todayMap = new Map((todayQuery.data ?? []).map((r) => [String(r._id), r.totalTime]));
        const yesterdayMap = new Map((yesterdayQuery.data ?? []).map((r) => [String(r._id), r.totalTime]));
        const ids = Array.from(new Set([...todayMap.keys(), ...yesterdayMap.keys()]));
        return {
            grid: { left: 40, right: 16, top: 34, bottom: 28 },
            tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
            legend: { top: 0, icon: 'circle', itemWidth: 8, itemHeight: 8, textStyle: { fontSize: 11 } },
            xAxis: {
                type: 'category',
                data: ids.map((id) => bucketLabel(id, classMap)),
                axisLabel: { fontSize: 11, color: '#64748b' }
            },
            yAxis: {
                type: 'value',
                axisLabel: { fontSize: 10, color: '#94a3b8' },
                splitLine: { lineStyle: { color: '#eef2f7' } }
            },
            series: [
                {
                    name: date,
                    type: 'bar',
                    barMaxWidth: 22,
                    data: ids.map((id) => todayMap.get(id) ?? 0),
                    itemStyle: { color: '#6366f1', borderRadius: [4, 4, 0, 0] }
                },
                {
                    name: prevDate,
                    type: 'bar',
                    barMaxWidth: 22,
                    data: ids.map((id) => yesterdayMap.get(id) ?? 0),
                    itemStyle: { color: '#c7d2fe', borderRadius: [4, 4, 0, 0] }
                }
            ]
        };
    }, [todayQuery.data, yesterdayQuery.data, classMap, date, prevDate]);

    const loading = todayQuery.isLoading || yesterdayQuery.isLoading;
    const error = todayQuery.error || yesterdayQuery.error;
    const empty = !(todayQuery.data?.length || yesterdayQuery.data?.length);

    return (
        <div className="reports-content">
            <div className="reports-toolbar">
                <div className="header-actions">
                    <input
                        className="input date-input"
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                    />
                </div>
            </div>
            <ReportPanel
                title={`${t('reports.compare')} (${date} / ${prevDate})`}
                loading={loading}
                error={error}
                empty={empty}
                onRetry={() => {
                    todayQuery.refetch();
                    yesterdayQuery.refetch();
                }}
            >
                <EChart option={option} height={360} />
            </ReportPanel>
        </div>
    );
}
