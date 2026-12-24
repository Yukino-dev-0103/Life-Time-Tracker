import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { Pencil, Plus, Target, Trash2 } from 'lucide-react';
import { createGoal, deleteGoal, fetchGoals, fetchLogsAggregate, updateGoal, type Goal } from '../api/client';
import { useToastStore } from '../stores/toastStore';
import { useT } from '../i18n/useT';
import Modal from '../components/ui/Modal';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/StateViews';
import { formatDuration, formatPercent, granularityRange } from '../utils/format';

interface GoalForm {
    name: string;
    estimatedTime: number;
    granularity: string;
    filter: string;
    start: string;
    end: string;
}

const emptyForm: GoalForm = {
    name: '',
    estimatedTime: 60,
    granularity: 'day',
    filter: '{}',
    start: '',
    end: ''
};

function goalToForm(goal: Goal): GoalForm {
    let filter = '{}';
    if (typeof goal.filter === 'string') filter = goal.filter || '{}';
    else if (goal.filter && typeof goal.filter === 'object') filter = JSON.stringify(goal.filter);
    return {
        name: goal.name,
        estimatedTime: goal.estimatedTime,
        granularity: goal.granularity,
        filter,
        start: goal.start ? dayjs(goal.start).format('YYYY-MM-DD') : '',
        end: goal.end ? dayjs(goal.end).format('YYYY-MM-DD') : ''
    };
}

function parseFilter(filter: Goal['filter']): Record<string, string | number | boolean | undefined> {
    try {
        if (filter && typeof filter === 'object')
            return filter as Record<string, string | number | boolean | undefined>;
        if (typeof filter === 'string' && filter.trim()) return JSON.parse(filter);
    } catch {
        /* ignore */
    }
    return {};
}

function GoalProgress({ goal }: { goal: Goal }) {
    const t = useT();
    const period = useMemo(() => granularityRange(goal.granularity), [goal.granularity]);
    const filter = useMemo(() => parseFilter(goal.filter), [goal.filter]);
    const query = useQuery({
        queryKey: ['goal-page-progress', goal._id, period.start, period.end],
        queryFn: () => fetchLogsAggregate({ sum: true, ...filter, start: period.start, end: period.end })
    });
    const time = query.data?.[0]?.totalTime ?? 0;
    const percent = goal.estimatedTime > 0 ? (time / goal.estimatedTime) * 100 : 0;
    const achieved = percent >= 100;
    return (
        <div className="goal-progress">
            <div className="progress-track">
                <div
                    className={'progress-fill' + (achieved ? ' done' : '')}
                    style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
                />
            </div>
            <span className="goal-progress-text">
                {formatDuration(time)} / {formatDuration(goal.estimatedTime)} · {formatPercent(percent)}
            </span>
            {achieved ? <span className="badge badge-positive">{t('goals.achieved')}</span> : null}
        </div>
    );
}

export default function Goals() {
    const t = useT();
    const queryClient = useQueryClient();
    const pushToast = useToastStore((s) => s.pushToast);
    const goalsQuery = useQuery({ queryKey: ['goals'], queryFn: fetchGoals });
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<Goal | null>(null);
    const [form, setForm] = useState<GoalForm>(emptyForm);
    const [formError, setFormError] = useState('');
    const [deleting, setDeleting] = useState<Goal | null>(null);

    const saveMutation = useMutation({
        mutationFn: async (payload: GoalForm) => {
            let parsedFilter: unknown;
            try {
                parsedFilter = payload.filter.trim() ? JSON.parse(payload.filter) : {};
            } catch {
                throw new Error('INVALID_FILTER');
            }
            const data = {
                name: payload.name.trim(),
                estimatedTime: Number(payload.estimatedTime) || 0,
                granularity: payload.granularity,
                filter: JSON.stringify(parsedFilter),
                start: payload.start ? dayjs(payload.start).startOf('day').toISOString() : undefined,
                end: payload.end ? dayjs(payload.end).endOf('day').toISOString() : undefined
            };
            if (editing) return updateGoal({ _id: editing._id, ...data });
            return createGoal(data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['goals'] });
            queryClient.invalidateQueries({ queryKey: ['goal-day-time'] });
            queryClient.invalidateQueries({ queryKey: ['goal-period-time'] });
            setModalOpen(false);
            setEditing(null);
            setFormError('');
            pushToast(t('goals.saved'), 'success');
        },
        onError: (err: Error) => {
            if (err.message === 'INVALID_FILTER') {
                setFormError(t('goals.invalidFilter'));
            } else {
                pushToast(t('goals.saveFailed'), 'error');
            }
        }
    });

    const deleteMutation = useMutation({
        mutationFn: (id: string) => deleteGoal(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['goals'] });
            setDeleting(null);
            pushToast(t('goals.deleted'), 'success');
        },
        onError: () => pushToast(t('common.error'), 'error')
    });

    const openCreate = () => {
        setEditing(null);
        setForm(emptyForm);
        setFormError('');
        setModalOpen(true);
    };
    const openEdit = (goal: Goal) => {
        setEditing(goal);
        setForm(goalToForm(goal));
        setFormError('');
        setModalOpen(true);
    };
    const submit = () => {
        if (!form.name.trim()) {
            setFormError(t('goals.name'));
            return;
        }
        if (!form.estimatedTime || form.estimatedTime <= 0) {
            setFormError(t('goals.estimatedTime'));
            return;
        }
        saveMutation.mutate(form);
    };
    const update = (key: keyof GoalForm, value: string | number) => setForm((f) => ({ ...f, [key]: value }));

    return (
        <div className="page goals-page">
            <div className="page-header">
                <div>
                    <h1>{t('goals.title')}</h1>
                </div>
                <button type="button" className="btn btn-primary" onClick={openCreate}>
                    <Plus size={14} /> {t('goals.new')}
                </button>
            </div>
            <section className="panel">
                {goalsQuery.isLoading ? (
                    <LoadingState label={t('common.loading')} />
                ) : goalsQuery.isError ? (
                    <ErrorState
                        message={t('common.error')}
                        retryLabel={t('common.retry')}
                        onRetry={() => goalsQuery.refetch()}
                    />
                ) : !goalsQuery.data?.length ? (
                    <EmptyState>{t('goals.empty')}</EmptyState>
                ) : (
                    <div className="goal-cards">
                        {goalsQuery.data.map((goal) => (
                            <div key={goal._id} className="goal-card">
                                <div className="goal-card-icon">
                                    <Target size={18} />
                                </div>
                                <div className="goal-card-body">
                                    <div className="goal-card-head">
                                        <span className="goal-card-name">{goal.name}</span>
                                        <span className="badge">{t(`granularity.${goal.granularity}`)}</span>
                                    </div>
                                    <div className="goal-card-meta">
                                        {t('goals.estimatedTime')}: {formatDuration(goal.estimatedTime)}
                                        {goal.start || goal.end ? (
                                            <span>
                                                {' '}
                                                · {goal.start ? dayjs(goal.start).format('YYYY-MM-DD') : '...'} ~{' '}
                                                {goal.end ? dayjs(goal.end).format('YYYY-MM-DD') : '...'}
                                            </span>
                                        ) : null}
                                    </div>
                                    <div className="goal-card-filter mono">
                                        {typeof goal.filter === 'string' ? goal.filter : JSON.stringify(goal.filter)}
                                    </div>
                                    <GoalProgress goal={goal} />
                                </div>
                                <div className="goal-card-actions">
                                    <button
                                        type="button"
                                        className="icon-btn"
                                        title={t('common.edit')}
                                        onClick={() => openEdit(goal)}
                                    >
                                        <Pencil size={14} />
                                    </button>
                                    <button
                                        type="button"
                                        className="icon-btn danger"
                                        title={t('common.delete')}
                                        onClick={() => setDeleting(goal)}
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            <Modal
                open={modalOpen}
                title={editing ? t('goals.editTitle') : t('goals.createTitle')}
                onClose={() => setModalOpen(false)}
                footer={
                    <>
                        <button type="button" className="btn" onClick={() => setModalOpen(false)}>
                            {t('common.cancel')}
                        </button>
                        <button
                            type="button"
                            className="btn btn-primary"
                            disabled={saveMutation.isPending}
                            onClick={submit}
                        >
                            {t('common.save')}
                        </button>
                    </>
                }
            >
                <div className="form-stack">
                    <label className="field">
                        <span>{t('goals.name')}</span>
                        <input className="input" value={form.name} onChange={(e) => update('name', e.target.value)} />
                    </label>
                    <div className="form-grid two">
                        <label className="field">
                            <span>{t('goals.estimatedTime')}</span>
                            <input
                                className="input"
                                type="number"
                                min={1}
                                value={form.estimatedTime}
                                onChange={(e) => update('estimatedTime', Number(e.target.value))}
                            />
                        </label>
                        <label className="field">
                            <span>{t('goals.granularity')}</span>
                            <select
                                className="input"
                                value={form.granularity}
                                onChange={(e) => update('granularity', e.target.value)}
                            >
                                {(['day', 'week', 'month', 'year'] as const).map((g) => (
                                    <option key={g} value={g}>
                                        {t(`granularity.${g}`)}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>
                    <div className="form-grid two">
                        <label className="field">
                            <span>{t('goals.start')}</span>
                            <input
                                className="input"
                                type="date"
                                value={form.start}
                                onChange={(e) => update('start', e.target.value)}
                            />
                        </label>
                        <label className="field">
                            <span>{t('goals.end')}</span>
                            <input
                                className="input"
                                type="date"
                                value={form.end}
                                onChange={(e) => update('end', e.target.value)}
                            />
                        </label>
                    </div>
                    <label className="field">
                        <span>{t('goals.filter')}</span>
                        <textarea
                            className="input textarea mono"
                            rows={3}
                            value={form.filter}
                            onChange={(e) => update('filter', e.target.value)}
                        />
                        <span className="field-help">{t('goals.filterHelp')}</span>
                    </label>
                    {formError ? <div className="form-error">{formError}</div> : null}
                </div>
            </Modal>

            <Modal
                open={!!deleting}
                title={t('common.confirm')}
                onClose={() => setDeleting(null)}
                width={420}
                footer={
                    <>
                        <button type="button" className="btn" onClick={() => setDeleting(null)}>
                            {t('common.cancel')}
                        </button>
                        <button
                            type="button"
                            className="btn btn-danger"
                            disabled={deleteMutation.isPending}
                            onClick={() => deleting && deleteMutation.mutate(deleting._id)}
                        >
                            {t('common.delete')}
                        </button>
                    </>
                }
            >
                <p>{deleting ? t('goals.deleteConfirm', { name: deleting.name }) : ''}</p>
            </Modal>
        </div>
    );
}
