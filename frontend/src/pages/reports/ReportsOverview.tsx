import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { fetchLogsAggregate } from '../../api/client';
import { useAppStore } from '../../stores/appStore';
import { useT } from '../../i18n/useT';
import EChart from '../../components/ui/EChart';
import { formatDuration } from '../../utils/format';
import { RangeControls, ReportPanel, bucketLabel, makeBarOption, makePieOption, type ReportBucket } from './common';

export default function ReportsOverview() {
    const t = useT();
    const classes = useAppStore((s) => s.classes);
    const [start, setStart] = useState(() => dayjs().subtract(30, 'day').format('YYYY-MM-DD'));
    const [end, setEnd] = useState(() => dayjs().format('YYYY-MM-DD'));
    const params = {
        sum: true,
        start: dayjs(start).startOf('day').toISOString(),
        end: dayjs(end).endOf('day').toISOString()
    };
    const classMap = useMemo(() => new Map(classes.map((c) => [c._id, c])), [classes]);
    const classQuery = useQuery({
        queryKey: ['report-overview-class', params.start, params.end],
        queryFn: () => fetchLogsAggregate({ ...params, group: 'classes' })
    });
    const tagQuery = useQuery({
        queryKey: ['report-overview-tag', params.start, params.end],
        queryFn: () => fetchLogsAggregate({ ...params, group: 'tags' })
    });
    const projectQuery = useQuery({
        queryKey: ['report-overview-project', params.start, params.end],
        queryFn: () => fetchLogsAggregate({ ...params, group: 'project' })
    });
    const totalQuery = useQuery({
        queryKey: ['report-overview-total', params.start, params.end],
        queryFn: () => fetchLogsAggregate(params)
    });
    const classRows = classQuery.data ?? [];
    const tagRows = tagQuery.data ?? [];
    const projectRows = projectQuery.data ?? [];
    const totalTime = totalQuery.data?.[0]?.totalTime ?? 0;
    const sumRows = (rows: ReportBucket[]) => rows.reduce((sum, row) => sum + (row.totalTime || 0), 0);

    const classOption = useMemo(
        () =>
            makePieOption(
                classRows.map((r) => ({
                    name: bucketLabel(r._id, classMap),
                    value: r.totalTime,
                    color: classMap.get(String(r._id))?.color
                }))
            ),
        [classRows, classMap]
    );
    const tagOption = useMemo(
        () =>
            makeBarOption(
                tagRows.slice(0, 12).map((r) => ({ name: bucketLabel(r._id), value: r.totalTime })),
                true
            ),
        [tagRows]
    );
    const projectOption = useMemo(
        () =>
            makeBarOption(
                projectRows.slice(0, 12).map((r) => ({ name: bucketLabel(r._id), value: r.totalTime })),
                true
            ),
        [projectRows]
    );

    return (
        <div className="reports-content">
            <div className="reports-toolbar">
                <RangeControls start={start} end={end} onStart={setStart} onEnd={setEnd} />
            </div>
            <div className="report-stat-row">
                <div className="stat-card">
                    <div className="stat-label">{t('reports.totalTime')}</div>
                    <div className="stat-value">{formatDuration(totalTime)}</div>
                </div>
                <div className="stat-card">
                    <div className="stat-label">{t('reports.classTime')}</div>
                    <div className="stat-value">{formatDuration(sumRows(classRows))}</div>
                </div>
                <div className="stat-card">
                    <div className="stat-label">{t('reports.tagTime')}</div>
                    <div className="stat-value">{tagRows.length}</div>
                </div>
                <div className="stat-card">
                    <div className="stat-label">{t('reports.projectTime')}</div>
                    <div className="stat-value">
                        {formatDuration(sumRows(projectRows.filter((r) => r._id !== null && r._id !== undefined)))}
                    </div>
                </div>
            </div>
            <div className="report-grid two">
                <ReportPanel
                    title={t('reports.classTime')}
                    loading={classQuery.isLoading}
                    error={classQuery.error}
                    empty={!classRows.length}
                    onRetry={() => classQuery.refetch()}
                >
                    <EChart option={classOption} height={280} />
                </ReportPanel>
                <ReportPanel
                    title={t('reports.topTags')}
                    loading={tagQuery.isLoading}
                    error={tagQuery.error}
                    empty={!tagRows.length}
                    onRetry={() => tagQuery.refetch()}
                >
                    <EChart option={tagOption} height={280} />
                </ReportPanel>
            </div>
            <ReportPanel
                title={t('reports.topProjects')}
                loading={projectQuery.isLoading}
                error={projectQuery.error}
                empty={!projectRows.length}
                onRetry={() => projectQuery.refetch()}
            >
                <EChart option={projectOption} height={300} />
            </ReportPanel>
        </div>
    );
}
