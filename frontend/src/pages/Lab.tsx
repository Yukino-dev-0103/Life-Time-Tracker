import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { EChartsCoreOption } from 'echarts/core';
import { fetchClassifyLogs, fetchLogsAggregate } from '../api/client';
import { useAppStore } from '../stores/appStore';
import { useT } from '../i18n/useT';
import EChart from '../components/ui/EChart';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/StateViews';

interface ClassifyTask {
    _id: { _id: string; name: string; parent?: unknown };
    totalTime: number;
    children?: ClassifyTask[];
}

interface ClassifyVersion {
    _id: { _id: string; name: string };
    totalTime: number;
    tasks?: ClassifyTask[];
}

interface ClassifyProject {
    _id: { _id: string; name: string };
    totalTime: number;
    versions?: ClassifyVersion[];
}

interface SunburstNode {
    name: string;
    value: number;
    children?: SunburstNode[];
}

type LabTab = 'pie' | 'lifeClass' | 'sunburst';

const PALETTE = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#0ea5e9', '#8b5cf6', '#14b8a6', '#f97316'];

function toSunburst(projects: ClassifyProject[]): SunburstNode[] {
    function mapTask(task: ClassifyTask): SunburstNode {
        const children = (task.children ?? []).map(mapTask);
        return {
            name: task._id?.name || 'task',
            value: task.totalTime || 0,
            children: children.length ? children : undefined
        };
    }
    return projects.map((project) => ({
        name: project._id?.name || 'project',
        value: project.totalTime || 0,
        children: (project.versions ?? []).map((version) => ({
            name: version._id?.name || 'version',
            value: version.totalTime || 0,
            children: (version.tasks ?? []).map(mapTask)
        }))
    }));
}

export default function Lab() {
    const t = useT();
    const [tab, setTab] = useState<LabTab>('pie');
    const classes = useAppStore((s) => s.classes);
    const classifyQuery = useQuery({
        queryKey: ['classify-logs'],
        queryFn: () => fetchClassifyLogs() as unknown as Promise<ClassifyProject[]>
    });
    const classSumQuery = useQuery({
        queryKey: ['logs-class-distribution'],
        queryFn: () => fetchLogsAggregate({ sum: true, group: 'classes' })
    });
    const classMap = useMemo(() => new Map(classes.map((c) => [c._id, c])), [classes]);

    const pieOption = useMemo<EChartsCoreOption>(() => {
        const projects = classifyQuery.data ?? [];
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
                    radius: ['42%', '70%'],
                    center: ['50%', '44%'],
                    label: { fontSize: 11 },
                    itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
                    data: projects.map((p, i) => ({
                        name: p._id?.name || 'project',
                        value: p.totalTime || 0,
                        itemStyle: { color: PALETTE[i % PALETTE.length] }
                    }))
                }
            ]
        };
    }, [classifyQuery.data]);

    const classOption = useMemo<EChartsCoreOption>(() => {
        const rows = classSumQuery.data ?? [];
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
                    radius: ['42%', '70%'],
                    center: ['50%', '44%'],
                    label: { fontSize: 11 },
                    itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
                    data: rows.map((row, i) => {
                        const cls = classMap.get(String(row._id));
                        return {
                            name: cls?.name ?? String(row._id),
                            value: row.totalTime,
                            itemStyle: { color: cls?.color || PALETTE[i % PALETTE.length] }
                        };
                    })
                }
            ]
        };
    }, [classSumQuery.data, classMap]);

    const sunburstOption = useMemo<EChartsCoreOption>(() => {
        const data = toSunburst(classifyQuery.data ?? []);
        return {
            tooltip: { trigger: 'item' },
            series: [
                {
                    type: 'sunburst',
                    data,
                    radius: ['12%', '92%'],
                    sort: undefined,
                    emphasis: { focus: 'ancestor' },
                    levels: [
                        {},
                        {
                            r0: '12%',
                            r: '42%',
                            itemStyle: { borderWidth: 2, borderColor: '#fff' },
                            label: { rotate: 0, fontSize: 11 }
                        },
                        {
                            r0: '42%',
                            r: '70%',
                            itemStyle: { borderWidth: 2, borderColor: '#fff' },
                            label: { align: 'right', fontSize: 10 }
                        },
                        {
                            r0: '70%',
                            r: '92%',
                            itemStyle: { borderWidth: 2, borderColor: '#fff' },
                            label: { position: 'outside', padding: 3, silent: false, fontSize: 10 }
                        }
                    ]
                }
            ]
        };
    }, [classifyQuery.data]);

    const tabs: { key: LabTab; labelKey: string }[] = [
        { key: 'pie', labelKey: 'lab.multiDayPie' },
        { key: 'lifeClass', labelKey: 'lab.lifeClass' },
        { key: 'sunburst', labelKey: 'lab.sunburst' }
    ];

    return (
        <div className="page lab-page">
            <div className="page-header">
                <div>
                    <h1>{t('lab.title')}</h1>
                </div>
            </div>
            <section className="panel">
                <div className="tabs">
                    {tabs.map((item) => (
                        <button
                            key={item.key}
                            type="button"
                            className={'tab-btn' + (tab === item.key ? ' active' : '')}
                            onClick={() => setTab(item.key)}
                        >
                            {t(item.labelKey)}
                        </button>
                    ))}
                </div>
                <div className="lab-chart">
                    {tab === 'pie' ? (
                        <LabChartBlock
                            title={t('lab.pieByProject')}
                            loading={classifyQuery.isLoading}
                            error={classifyQuery.error}
                            onRetry={() => classifyQuery.refetch()}
                            empty={!classifyQuery.data?.length}
                            option={pieOption}
                        />
                    ) : tab === 'lifeClass' ? (
                        <LabChartBlock
                            title={t('lab.pieByClass')}
                            loading={classSumQuery.isLoading}
                            error={classSumQuery.error}
                            onRetry={() => classSumQuery.refetch()}
                            empty={!classSumQuery.data?.length}
                            option={classOption}
                        />
                    ) : (
                        <LabChartBlock
                            title={t('lab.sunburstHint')}
                            loading={classifyQuery.isLoading}
                            error={classifyQuery.error}
                            onRetry={() => classifyQuery.refetch()}
                            empty={!classifyQuery.data?.length}
                            option={sunburstOption}
                            height={420}
                        />
                    )}
                </div>
            </section>
        </div>
    );
}

function LabChartBlock({
    title,
    loading,
    error,
    onRetry,
    empty,
    option,
    height = 360
}: {
    title: string;
    loading: boolean;
    error: unknown;
    onRetry: () => void;
    empty: boolean;
    option: EChartsCoreOption;
    height?: number;
}) {
    const t = useT();
    return (
        <div>
            <div className="lab-chart-title">{title}</div>
            {loading ? (
                <LoadingState label={t('common.loading')} />
            ) : error ? (
                <ErrorState message={t('common.error')} retryLabel={t('common.retry')} onRetry={onRetry} />
            ) : empty ? (
                <EmptyState>{t('common.noData')}</EmptyState>
            ) : (
                <EChart option={option} height={height} />
            )}
        </div>
    );
}
