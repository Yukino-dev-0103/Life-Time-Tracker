import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import type { EChartsCoreOption } from 'echarts/core';
import { fetchLogs, fetchLogsAggregate } from '../../api/client';
import { useAppStore } from '../../stores/appStore';
import { useT } from '../../i18n/useT';
import EChart from '../../components/ui/EChart';
import { ReportPanel, bucketLabel, makeBarOption, makeCalendarHeatmapOption, makePieOption } from './common';

interface SunNode {
    name: string;
    value: number;
    children?: SunNode[];
}

interface DraftNode {
    name: string;
    value: number;
    children: Map<string, DraftNode>;
}

function addToNode(map: Map<string, DraftNode>, name: string, value: number): DraftNode {
    let node = map.get(name);
    if (!node) {
        node = { name, value: 0, children: new Map() };
        map.set(name, node);
    }
    node.value += value;
    return node;
}

function draftToSun(nodes: Map<string, DraftNode>): SunNode[] {
    return Array.from(nodes.values())
        .map((node) => ({
            name: node.name,
            value: node.value,
            children: node.children.size ? draftToSun(node.children) : undefined
        }))
        .sort((a, b) => b.value - a.value);
}

export default function ReportsAnnual() {
    const t = useT();
    const classes = useAppStore((s) => s.classes);
    const currentYear = dayjs().year();
    const [year, setYear] = useState(currentYear);
    const years = useMemo(() => {
        const list: number[] = [];
        for (let y = currentYear; y >= 2014; y--) list.push(y);
        return list;
    }, [currentYear]);
    const startIso = dayjs(`${year}-01-01`).startOf('year').toISOString();
    const endIso = dayjs(`${year}-12-31`).endOf('year').toISOString();
    const prevStartIso = dayjs(`${year - 1}-01-01`).startOf('year').toISOString();
    const prevEndIso = dayjs(`${year - 1}-12-31`).endOf('year').toISOString();
    const classMap = useMemo(() => new Map(classes.map((c) => [c._id, c])), [classes]);

    const sportQuery = useQuery({
        queryKey: ['report-annual-sport', year],
        queryFn: () => fetchLogsAggregate({ sum: true, group: 'date.day', classes: 'SPR', start: startIso, end: endIso })
    });
    const classQuery = useQuery({
        queryKey: ['report-annual-class', year],
        queryFn: () => fetchLogsAggregate({ sum: true, group: 'classes', start: startIso, end: endIso })
    });
    const tagQuery = useQuery({
        queryKey: ['report-annual-tag', year],
        queryFn: () => fetchLogsAggregate({ sum: true, group: 'tags', start: startIso, end: endIso })
    });
    const projectQuery = useQuery({
        queryKey: ['report-annual-project', year],
        queryFn: () => fetchLogsAggregate({ sum: true, group: 'project', start: startIso, end: endIso })
    });
    const dailyQuery = useQuery({
        queryKey: ['report-annual-daily', year],
        queryFn: () => fetchLogsAggregate({ sum: true, group: 'date.day', start: startIso, end: endIso })
    });
    const prevDailyQuery = useQuery({
        queryKey: ['report-annual-daily', year - 1],
        queryFn: () => fetchLogsAggregate({ sum: true, group: 'date.day', start: prevStartIso, end: prevEndIso })
    });
    const sunburstQuery = useQuery({
        queryKey: ['report-annual-sunburst', year],
        queryFn: () => fetchLogs({ start: startIso, end: endIso, populate: true, sort: 'start:1', limit: 5000 })
    });

    const sportRows = sportQuery.data ?? [];
    const heatmapOption = useMemo(() => makeCalendarHeatmapOption(sportRows, year), [sportRows, year]);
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
    const tagOption = useMemo(
        () =>
            makeBarOption(
                (tagQuery.data ?? []).slice(0, 10).map((r) => ({ name: bucketLabel(r._id), value: r.totalTime })),
                true
            ),
        [tagQuery.data]
    );
    const projectOption = useMemo(
        () =>
            makeBarOption(
                (projectQuery.data ?? []).slice(0, 10).map((r) => ({ name: bucketLabel(r._id), value: r.totalTime })),
                true
            ),
        [projectQuery.data]
    );

    const trendOption = useMemo<EChartsCoreOption>(() => {
        const toMonthTotals = (rows: typeof sportRows) => {
            const months = Array.from({ length: 12 }, () => 0);
            for (const row of rows) {
                const m = dayjs(String(row._id)).month();
                if (m >= 0 && m < 12) months[m] += row.totalTime || 0;
            }
            return months;
        };
        const current = toMonthTotals(dailyQuery.data ?? []);
        const previous = toMonthTotals(prevDailyQuery.data ?? []);
        return {
            grid: { left: 42, right: 16, top: 34, bottom: 26 },
            tooltip: { trigger: 'axis' },
            legend: { top: 0, icon: 'circle', itemWidth: 8, itemHeight: 8, textStyle: { fontSize: 11 } },
            xAxis: {
                type: 'category',
                data: Array.from({ length: 12 }, (_, i) => `${i + 1}月`),
                axisLabel: { fontSize: 10, color: '#94a3b8' }
            },
            yAxis: { type: 'value', axisLabel: { fontSize: 10, color: '#94a3b8' }, splitLine: { lineStyle: { color: '#eef2f7' } } },
            series: [
                { name: String(year), type: 'bar', barMaxWidth: 16, data: current, itemStyle: { color: '#6366f1', borderRadius: [4, 4, 0, 0] } },
                { name: String(year - 1), type: 'bar', barMaxWidth: 16, data: previous, itemStyle: { color: '#cbd5e1', borderRadius: [4, 4, 0, 0] } }
            ]
        };
    }, [dailyQuery.data, prevDailyQuery.data, year]);

    const sunburstOption = useMemo<EChartsCoreOption>(() => {
        const roots = new Map<string, DraftNode>();
        for (const log of sunburstQuery.data ?? []) {
            if (!log.len || log.len <= 0) continue;
            const project = log.project && typeof log.project === 'object' ? log.project : null;
            const version = log.version && typeof log.version === 'object' ? log.version : null;
            const task = log.task && typeof log.task === 'object' ? log.task : null;
            const pNode = addToNode(roots, project?.name || '未分类项目', log.len);
            const vNode = addToNode(pNode.children, version?.name || '默认版本', log.len);
            addToNode(vNode.children, task?.name || '未分类任务', log.len);
        }
        return {
            tooltip: { trigger: 'item', formatter: '{b}: {c} min' },
            series: [
                {
                    type: 'sunburst',
                    data: draftToSun(roots),
                    radius: ['12%', '92%'],
                    emphasis: { focus: 'ancestor' },
                    levels: [
                        {},
                        { r0: '12%', r: '42%', itemStyle: { borderWidth: 2, borderColor: '#fff' }, label: { rotate: 0, fontSize: 11 } },
                        { r0: '42%', r: '70%', itemStyle: { borderWidth: 2, borderColor: '#fff' }, label: { align: 'right', fontSize: 10 } },
                        { r0: '70%', r: '92%', itemStyle: { borderWidth: 2, borderColor: '#fff' }, label: { position: 'outside', padding: 3, fontSize: 10 } }
                    ]
                }
            ]
        };
    }, [sunburstQuery.data]);

    return (
        <div className="reports-content">
            <div className="reports-toolbar">
                <div className="header-actions">
                    <span className="muted">{t('reports.year')}</span>
                    <select className="input year-input" value={year} onChange={(e) => setYear(Number(e.target.value))}>
                        {years.map((y) => (
                            <option key={y} value={y}>
                                {y}
                            </option>
                        ))}
                    </select>
                </div>
            </div>
            <div className="report-grid two">
                <ReportPanel
                    title={t('reports.yearlyTrend')}
                    loading={dailyQuery.isLoading || prevDailyQuery.isLoading}
                    error={dailyQuery.error || prevDailyQuery.error}
                    empty={!(dailyQuery.data?.length || prevDailyQuery.data?.length)}
                    onRetry={() => {
                        dailyQuery.refetch();
                        prevDailyQuery.refetch();
                    }}
                >
                    <EChart option={trendOption} height={300} />
                </ReportPanel>
                <ReportPanel
                    title={t('reports.sportHeatmap')}
                    loading={sportQuery.isLoading}
                    error={sportQuery.error}
                    empty={!sportRows.length}
                    onRetry={() => sportQuery.refetch()}
                >
                    <EChart option={heatmapOption} height={250} />
                </ReportPanel>
            </div>
            <ReportPanel
                title={t('reports.annualSunburst')}
                loading={sunburstQuery.isLoading}
                error={sunburstQuery.error}
                empty={!sunburstQuery.data?.some((l) => l.len > 0)}
                onRetry={() => sunburstQuery.refetch()}
            >
                <EChart option={sunburstOption} height={420} />
            </ReportPanel>
            <div className="report-grid two">
                <ReportPanel title={t('reports.classTime')} loading={classQuery.isLoading} error={classQuery.error} empty={!classQuery.data?.length} onRetry={() => classQuery.refetch()}>
                    <EChart option={classOption} height={280} />
                </ReportPanel>
                <ReportPanel title={t('reports.topTags')} loading={tagQuery.isLoading} error={tagQuery.error} empty={!tagQuery.data?.length} onRetry={() => tagQuery.refetch()}>
                    <EChart option={tagOption} height={280} />
                </ReportPanel>
            </div>
            <ReportPanel title={t('reports.topProjects')} loading={projectQuery.isLoading} error={projectQuery.error} empty={!projectQuery.data?.length} onRetry={() => projectQuery.refetch()}>
                <EChart option={projectOption} height={300} />
            </ReportPanel>
        </div>
    );
}
