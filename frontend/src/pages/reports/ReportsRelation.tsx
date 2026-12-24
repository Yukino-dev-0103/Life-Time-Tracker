import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { fetchLogsAggregate, fetchPeoples } from '../../api/client';
import { useT } from '../../i18n/useT';
import EChart from '../../components/ui/EChart';
import { RangeControls, ReportPanel, makeBarOption } from './common';

export default function ReportsRelation() {
    const t = useT();
    const [start, setStart] = useState(() => dayjs().subtract(30, 'day').format('YYYY-MM-DD'));
    const [end, setEnd] = useState(() => dayjs().format('YYYY-MM-DD'));
    const startIso = dayjs(start).startOf('day').toISOString();
    const endIso = dayjs(end).endOf('day').toISOString();

    const peopleQuery = useQuery({ queryKey: ['peoples'], queryFn: fetchPeoples });
    const query = useQuery({
        queryKey: ['report-relations', startIso, endIso],
        queryFn: () => fetchLogsAggregate({ sum: true, group: 'peoples', start: startIso, end: endIso })
    });
    const peopleMap = useMemo(() => new Map((peopleQuery.data ?? []).map((p) => [p._id, p])), [peopleQuery.data]);
    const rows = useMemo(
        () =>
            (query.data ?? [])
                .filter((r) => r._id !== null && r._id !== undefined)
                .map((r) => {
                    const id = String(r._id);
                    return { name: peopleMap.get(id)?.name || id, value: r.totalTime };
                })
                .sort((a, b) => b.value - a.value),
        [query.data, peopleMap]
    );
    const option = useMemo(() => makeBarOption(rows.slice(0, 15), true), [rows]);
    const people = peopleQuery.data ?? [];

    return (
        <div className="reports-content">
            <div className="reports-toolbar">
                <RangeControls start={start} end={end} onStart={setStart} onEnd={setEnd} />
            </div>
            <ReportPanel
                title={t('reports.peopleTime')}
                loading={query.isLoading}
                error={query.error}
                empty={!rows.length}
                onRetry={() => query.refetch()}
            >
                <EChart option={option} height={300} />
            </ReportPanel>
            <section className="panel">
                <div className="panel-header">
                    <h2>{t('reports.relations')}</h2>
                </div>
                {people.length === 0 ? (
                    <div className="state-view state-empty">{t('reports.noPeople')}</div>
                ) : (
                    <div className="people-grid">
                        {people.map((person) => (
                            <div key={person._id} className="person-card">
                                <div className="person-name">{person.name || person._id}</div>
                                <div className="row-badges">
                                    {(person.relations ?? []).length ? (
                                        (person.relations ?? []).map((rel) => (
                                            <span key={rel} className="chip chip-soft">
                                                {peopleMap.get(rel)?.name || rel}
                                            </span>
                                        ))
                                    ) : (
                                        <span className="muted">-</span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}
