import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import type { EChartsCoreOption } from 'echarts/core';
import { HeartPulse, Plus } from 'lucide-react';
import { createAffect, createAffectRecords, fetchAffectRecords, fetchAffects, type Affect } from '../api/client';
import { useToastStore } from '../stores/toastStore';
import { useT } from '../i18n/useT';
import EChart from '../components/ui/EChart';
import Modal from '../components/ui/Modal';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/StateViews';

export default function Affects() {
    const t = useT();
    const queryClient = useQueryClient();
    const pushToast = useToastStore((s) => s.pushToast);
    const [affectModalOpen, setAffectModalOpen] = useState(false);
    const [recordModalOpen, setRecordModalOpen] = useState(false);
    const [newName, setNewName] = useState('');
    const [newType, setNewType] = useState<'P' | 'N'>('P');
    const [scores, setScores] = useState<Record<string, number>>({});

    const affectsQuery = useQuery({ queryKey: ['affects'], queryFn: fetchAffects });
    const positive = affectsQuery.data?.P ?? [];
    const negative = affectsQuery.data?.N ?? [];
    const allAffects = useMemo(() => [...positive, ...negative], [positive, negative]);

    const createAffectMutation = useMutation({
        mutationFn: () => createAffect({ name: newName.trim(), type: newType }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['affects'] });
            setAffectModalOpen(false);
            setNewName('');
            pushToast(t('affects.affectCreated'), 'success');
        },
        onError: () => pushToast(t('common.error'), 'error')
    });
    const createRecordsMutation = useMutation({
        mutationFn: () => createAffectRecords(scores),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['affect-records'] });
            setRecordModalOpen(false);
            pushToast(t('affects.recordSaved'), 'success');
        },
        onError: () => pushToast(t('common.error'), 'error')
    });

    const openRecordModal = () => {
        const initial: Record<string, number> = {};
        allAffects.forEach((a) => {
            initial[a._id] = scores[a._id] ?? 5;
        });
        setScores(initial);
        setRecordModalOpen(true);
    };

    return (
        <div className="page affects-page">
            <div className="page-header">
                <div>
                    <h1>{t('affects.title')}</h1>
                </div>
                <div className="header-actions">
                    <button type="button" className="btn" onClick={() => setAffectModalOpen(true)}>
                        <HeartPulse size={14} /> {t('affects.newAffect')}
                    </button>
                    <button
                        type="button"
                        className="btn btn-primary"
                        disabled={!allAffects.length}
                        onClick={openRecordModal}
                    >
                        <Plus size={14} /> {t('affects.newRecord')}
                    </button>
                </div>
            </div>
            {affectsQuery.isLoading ? (
                <section className="panel">
                    <LoadingState label={t('common.loading')} />
                </section>
            ) : affectsQuery.isError ? (
                <section className="panel">
                    <ErrorState
                        message={t('affects.loadFailed')}
                        retryLabel={t('common.retry')}
                        onRetry={() => affectsQuery.refetch()}
                    />
                </section>
            ) : !allAffects.length ? (
                <section className="panel">
                    <EmptyState>{t('affects.empty')}</EmptyState>
                </section>
            ) : (
                <div className="affect-sections">
                    <AffectGroup title={t('affects.positive')} affects={positive} tone="positive" />
                    <AffectGroup title={t('affects.negative')} affects={negative} tone="negative" />
                </div>
            )}

            <Modal
                open={affectModalOpen}
                title={t('affects.newAffect')}
                onClose={() => setAffectModalOpen(false)}
                width={420}
                footer={
                    <>
                        <button type="button" className="btn" onClick={() => setAffectModalOpen(false)}>
                            {t('common.cancel')}
                        </button>
                        <button
                            type="button"
                            className="btn btn-primary"
                            disabled={!newName.trim() || createAffectMutation.isPending}
                            onClick={() => createAffectMutation.mutate()}
                        >
                            {t('common.create')}
                        </button>
                    </>
                }
            >
                <div className="form-stack">
                    <label className="field">
                        <span>{t('affects.name')}</span>
                        <input className="input" value={newName} onChange={(e) => setNewName(e.target.value)} />
                    </label>
                    <label className="field">
                        <span>{t('affects.type')}</span>
                        <select
                            className="input"
                            value={newType}
                            onChange={(e) => setNewType(e.target.value as 'P' | 'N')}
                        >
                            <option value="P">{t('affects.positive')}</option>
                            <option value="N">{t('affects.negative')}</option>
                        </select>
                    </label>
                </div>
            </Modal>

            <Modal
                open={recordModalOpen}
                title={t('affects.recordTitle')}
                onClose={() => setRecordModalOpen(false)}
                width={560}
                footer={
                    <>
                        <button type="button" className="btn" onClick={() => setRecordModalOpen(false)}>
                            {t('common.cancel')}
                        </button>
                        <button
                            type="button"
                            className="btn btn-primary"
                            disabled={createRecordsMutation.isPending}
                            onClick={() => createRecordsMutation.mutate()}
                        >
                            {t('common.save')}
                        </button>
                    </>
                }
            >
                <div className="score-list">
                    {allAffects.map((affect) => (
                        <div key={affect._id} className="score-row">
                            <span className={`badge ${affect.type === 'P' ? 'badge-positive' : 'badge-negative'}`}>
                                {affect.name}
                            </span>
                            <input
                                type="range"
                                min={0}
                                max={10}
                                value={scores[affect._id] ?? 5}
                                onChange={(e) =>
                                    setScores((prev) => ({ ...prev, [affect._id]: Number(e.target.value) }))
                                }
                            />
                            <span className="score-value">{scores[affect._id] ?? 5}</span>
                        </div>
                    ))}
                </div>
            </Modal>
        </div>
    );
}

function AffectGroup({ title, affects, tone }: { title: string; affects: Affect[]; tone: 'positive' | 'negative' }) {
    return (
        <section className="panel affect-group">
            <div className="panel-header">
                <h2>{title}</h2>
            </div>
            {affects.length === 0 ? (
                <EmptyState>{'-'}</EmptyState>
            ) : (
                <div className="affect-grid">
                    {affects.map((affect) => (
                        <AffectTrend key={affect._id} affect={affect} tone={tone} />
                    ))}
                </div>
            )}
        </section>
    );
}

function AffectTrend({ affect, tone }: { affect: Affect; tone: 'positive' | 'negative' }) {
    const t = useT();
    const start = dayjs().subtract(6, 'day').startOf('day').toISOString();
    const end = dayjs().endOf('day').toISOString();
    const query = useQuery({
        queryKey: ['affect-records', affect._id, start, end],
        queryFn: () => fetchAffectRecords({ from: start, to: end, affectId: affect._id })
    });
    const records = useMemo(() => query.data ?? [], [query.data]);
    const option = useMemo<EChartsCoreOption>(() => {
        const color = tone === 'positive' ? '#10b981' : '#f59e0b';
        return {
            grid: { left: 30, right: 10, top: 14, bottom: 22 },
            tooltip: { trigger: 'axis' },
            xAxis: {
                type: 'category',
                data: records.map((r) => dayjs(r.createTime).format('MM-DD HH:mm')),
                axisLabel: { fontSize: 10, color: '#94a3b8' }
            },
            yAxis: {
                type: 'value',
                min: 0,
                max: 10,
                axisLabel: { fontSize: 10, color: '#94a3b8' },
                splitLine: { lineStyle: { color: '#eef2f7' } }
            },
            series: [
                {
                    type: 'line',
                    smooth: true,
                    data: records.map((r) => r.score),
                    symbolSize: 6,
                    lineStyle: { color, width: 2 },
                    itemStyle: { color }
                }
            ]
        };
    }, [records, tone]);

    return (
        <div className="affect-card">
            <div className="affect-card-head">
                <span className={`badge ${tone === 'positive' ? 'badge-positive' : 'badge-negative'}`}>
                    {affect.name}
                </span>
                <span className="muted">{t('affects.trendTitle')}</span>
            </div>
            {query.isLoading ? (
                <LoadingState label={t('common.loading')} />
            ) : records.length === 0 ? (
                <EmptyState>{t('common.noData')}</EmptyState>
            ) : (
                <EChart option={option} height={160} />
            )}
        </div>
    );
}
