import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import type { EChartsCoreOption } from 'echarts/core';
import { fetchLogsAggregate } from '../../api/client';
import { useAppStore } from '../../stores/appStore';
import { useT } from '../../i18n/useT';
import EChart from '../../components/ui/EChart';
import { RangeControls, ReportPanel, bucketLabel, makePieOption } from './common';

export default function ReportsClasses() {
    const t = useT();
    const classes = useAppStore((s) => s.classes);
    const [start, setStart] = useState(() => dayjs().subtract(30, 'day').format('YYYY-MM-DD'));
    const [end, setEnd] = useState(() => dayjs().format('YYYY-MM-DD'));
    const startIso = dayjs(start).startOf('day').toISOString();
    const endIso = dayjs(end).endOf('day').toISOString();
    const classMap = useMemo(() => new Map(classes.map((c) => [c._id, c])), [classes]);

    const classQuery = useQuery({
        queryKey: ['report-classes-pie', startIso, endIso],
        queryFn: () => fetchLogsAggregate({ sum: true, group: 'classes', start: startIso, end: endIso })
    });
    const trendQuery = useQuery({
        queryKey: ['report-classes-trend', startIso, endIso, classes.map((c) => c._id).join(',')],
        queryFn: async () => {
            const results = await Promise.all(
                classes.map(async (cls) => ({
                    cls,
                    rows: await fetchLogsAggregate({
                        sum: true,
                        group: 'date.day',
                        classes: cls._id,
                        start: startIso,
                        end: endIso
                    })
                }))
            );
            return results;
        },
        enabled: classes.length > 0
    });

    const pieOption = useMemo(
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

    const trendOption = useMemo<EChartsCoreOption>(() => {
        const dates: string[] = [];
        const startDay = dayjs(start).startOf('day');
        const endDay = dayjs(end).startOf('day');
        const days = Math.max(0, endDay.diff(startDay, 'day'));
        for (let i = 0; i <= days; i++) dates.push(startDay.add(i, 'day').format('YYYY-MM-DD'));
        const series = (trendQuery.data ?? []).map(({ cls, rows }) => {
            const map = new Map(rows.map((r) => [String(r._id), r.totalTime]));
            return {
                name: cls.name,
                type: 'line',
                smooth: true,
                showSymbol: false,
                stack: 'total',
                areaStyle: { opacity: 0.15 },
                lineStyle: { color: cls.color || '#6366f1', width: 2 },
                itemStyle: { color: cls.color || '#6366f1' },
                data: dates.map((d) => map.get(d) ?? 0)
            };
        });
        return {
            tooltip: { trigger: 'axis' },
            legend: {
                top: 0,
                type: 'scroll',
                icon: 'circle',
                itemWidth: 8,
                itemHeight: 8,
                textStyle: { fontSize: 11 }
            },
            grid: { left: 38, right: 16, top: 36, bottom: 26 },
            xAxis: {
                type: 'category',
                data: dates.map((d) => d.slice(5)),
                axisLabel: { fontSize: 10, color: '#94a3b8' }
            },
            yAxis: {
                type: 'value',
                axisLabel: { fontSize: 10, color: '#94a3b8' },
                splitLine: { lineStyle: { color: '#eef2f7' } }
            },
            series
        };
    }, [trendQuery.data, start, end]);

    const trendEmpty = !trendQuery.data || trendQuery.data.every((item) => item.rows.length === 0);

    return (
        <div className="reports-content">
            <div className="reports-toolbar">
                <RangeControls start={start} end={end} onStart={setStart} onEnd={setEnd} />
            </div>
            <ReportPanel
                title={t('reports.classTrend')}
                loading={trendQuery.isLoading}
                error={trendQuery.error}
                empty={trendEmpty}
                onRetry={() => trendQuery.refetch()}
            >
                <EChart option={trendOption} height={320} />
            </ReportPanel>
            <ReportPanel
                title={t('reports.classTime')}
                loading={classQuery.isLoading}
                error={classQuery.error}
                empty={!classQuery.data?.length}
                onRetry={() => classQuery.refetch()}
            >
                <EChart option={pieOption} height={300} />
            </ReportPanel>
        </div>
    );
}
