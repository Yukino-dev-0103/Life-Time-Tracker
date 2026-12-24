import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { fetchLogsAggregate } from '../../api/client';
import { useAppStore } from '../../stores/appStore';
import { useT } from '../../i18n/useT';
import EChart from '../../components/ui/EChart';
import { ReportPanel, bucketLabel, makeBarOption, makeCalendarHeatmapOption, makePieOption } from './common';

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
    const classMap = useMemo(() => new Map(classes.map((c) => [c._id, c])), [classes]);

    const sportQuery = useQuery({
        queryKey: ['report-annual-sport', year],
        queryFn: () =>
            fetchLogsAggregate({ sum: true, group: 'date.day', classes: 'SPR', start: startIso, end: endIso })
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
            <ReportPanel
                title={t('reports.sportHeatmap')}
                loading={sportQuery.isLoading}
                error={sportQuery.error}
                empty={!sportRows.length}
                onRetry={() => sportQuery.refetch()}
            >
                <EChart option={heatmapOption} height={250} />
            </ReportPanel>
            <div className="report-grid two">
                <ReportPanel
                    title={t('reports.classTime')}
                    loading={classQuery.isLoading}
                    error={classQuery.error}
                    empty={!classQuery.data?.length}
                    onRetry={() => classQuery.refetch()}
                >
                    <EChart option={classOption} height={280} />
                </ReportPanel>
                <ReportPanel
                    title={t('reports.topTags')}
                    loading={tagQuery.isLoading}
                    error={tagQuery.error}
                    empty={!tagQuery.data?.length}
                    onRetry={() => tagQuery.refetch()}
                >
                    <EChart option={tagOption} height={280} />
                </ReportPanel>
            </div>
            <ReportPanel
                title={t('reports.topProjects')}
                loading={projectQuery.isLoading}
                error={projectQuery.error}
                empty={!projectQuery.data?.length}
                onRetry={() => projectQuery.refetch()}
            >
                <EChart option={projectOption} height={300} />
            </ReportPanel>
        </div>
    );
}
