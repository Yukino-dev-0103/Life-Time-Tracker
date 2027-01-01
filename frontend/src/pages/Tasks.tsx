import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { CheckCircle2, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { createTask, deleteTask, fetchProjects, fetchTasks, updateTask, type Project, type Task } from '../api/client';
import { useToastStore } from '../stores/toastStore';
import { useT } from '../i18n/useT';
import Modal from '../components/ui/Modal';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/StateViews';
import { formatDuration } from '../utils/format';

type Status = 'doing' | 'done';

interface TaskForm {
    name: string;
    progress: number;
    estimatedTime: number;
    marked: boolean;
    tags: string;
}

interface CreateTaskForm extends TaskForm {
    projectId: string;
    versionId: string;
}

const emptyCreateForm: CreateTaskForm = {
    name: '',
    progress: 0,
    estimatedTime: 0,
    marked: false,
    tags: '',
    projectId: '',
    versionId: ''
};

function taskToForm(task: Task): TaskForm {
    return {
        name: task.name,
        progress: task.progress ?? 0,
        estimatedTime: task.estimatedTime ?? 0,
        marked: !!task.marked,
        tags: (task.tags ?? []).join(', ')
    };
}

export default function Tasks() {
    const t = useT();
    const queryClient = useQueryClient();
    const pushToast = useToastStore((s) => s.pushToast);
    const [status, setStatus] = useState<Status>('doing');
    const [keyword, setKeyword] = useState('');
    const [editing, setEditing] = useState<Task | null>(null);
    const [form, setForm] = useState<TaskForm | null>(null);
    const [deleting, setDeleting] = useState<Task | null>(null);
    const [createOpen, setCreateOpen] = useState(false);
    const [createForm, setCreateForm] = useState<CreateTaskForm>(emptyCreateForm);

    const tasksQuery = useQuery({
        queryKey: ['tasks-page', status],
        queryFn: () =>
            fetchTasks({
                status,
                parent: 'null',
                calculateTimeConsume: true
            })
    });
    const projectsQuery = useQuery({
        queryKey: ['projects-lite'],
        queryFn: () => fetchProjects()
    });
    const projectMap = useMemo(
        () => new Map<string, Project>((projectsQuery.data ?? []).map((p) => [p._id, p])),
        [projectsQuery.data]
    );
    const filtered = useMemo(() => {
        const q = keyword.trim().toLowerCase();
        if (!q) return tasksQuery.data ?? [];
        return (tasksQuery.data ?? []).filter((task) => task.name.toLowerCase().includes(q));
    }, [tasksQuery.data, keyword]);

    const invalidateTasks = () => {
        queryClient.invalidateQueries({ queryKey: ['tasks-page'] });
        queryClient.invalidateQueries({ queryKey: ['tasks-recent'] });
        queryClient.invalidateQueries({ queryKey: ['appInfo'] });
    };

    const updateMutation = useMutation({
        mutationFn: ({ id, data }: { id: string; data: Record<string, unknown> }) => updateTask(id, data),
        onSuccess: () => {
            invalidateTasks();
            setEditing(null);
            setForm(null);
            pushToast(t('tasks.saved'), 'success');
        },
        onError: () => pushToast(t('tasks.saveFailed'), 'error')
    });
    const deleteMutation = useMutation({
        mutationFn: (id: string) => deleteTask(id),
        onSuccess: () => {
            invalidateTasks();
            setDeleting(null);
            pushToast(t('tasks.deleted'), 'success');
        },
        onError: () => pushToast(t('common.error'), 'error')
    });
    const createMutation = useMutation({
        mutationFn: () =>
            createTask({
                name: createForm.name.trim(),
                projectId: createForm.projectId || undefined,
                versionId: createForm.versionId || undefined,
                progress: Number(createForm.progress) || 0,
                estimatedTime: Number(createForm.estimatedTime) || 0,
                marked: createForm.marked,
                tags: createForm.tags
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                children: [],
                createTime: new Date().toISOString(),
                lastActiveTime: new Date().toISOString()
            }),
        onSuccess: () => {
            invalidateTasks();
            queryClient.invalidateQueries({ queryKey: ['projects'] });
            queryClient.invalidateQueries({ queryKey: ['projects-lite'] });
            setCreateOpen(false);
            setCreateForm(emptyCreateForm);
            pushToast(t('tasks.created'), 'success');
        },
        onError: () => pushToast(t('tasks.createFailed'), 'error')
    });

    const openCreate = () => {
        setCreateForm(emptyCreateForm);
        setCreateOpen(true);
    };
    const submitCreate = () => {
        if (!createForm.name.trim()) {
            pushToast(t('tasks.nameRequired'), 'error');
            return;
        }
        createMutation.mutate();
    };
    const createVersions = useMemo(
        () => (projectsQuery.data ?? []).find((p) => p._id === createForm.projectId)?.versions ?? [],
        [projectsQuery.data, createForm.projectId]
    );

    const openEdit = (task: Task) => {
        setEditing(task);
        setForm(taskToForm(task));
    };
    const saveEdit = () => {
        if (!editing || !form) return;
        updateMutation.mutate({
            id: editing._id,
            data: {
                name: form.name.trim(),
                progress: Number(form.progress) || 0,
                estimatedTime: Number(form.estimatedTime) || 0,
                marked: form.marked,
                tags: form.tags
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean)
            }
        });
    };
    const quickProgress = (task: Task, progress: number) => {
        updateMutation.mutate({ id: task._id, data: { progress } });
    };

    return (
        <div className="page tasks-page">
            <div className="page-header">
                <div>
                    <h1>{t('tasks.title')}</h1>
                </div>
                <div className="header-actions">
                    <button type="button" className="btn btn-create" onClick={openCreate}>
                        <Plus size={14} /> {t('tasks.new')}
                    </button>
                    <input
                        className="input search-input"
                        value={keyword}
                        placeholder={`${t('tasks.title')}…`}
                        onChange={(e) => setKeyword(e.target.value)}
                    />
                    <div className="segmented">
                        <button
                            type="button"
                            className={status === 'doing' ? 'active' : ''}
                            onClick={() => setStatus('doing')}
                        >
                            {t('tasks.doing')}
                        </button>
                        <button
                            type="button"
                            className={status === 'done' ? 'active' : ''}
                            onClick={() => setStatus('done')}
                        >
                            {t('tasks.done')}
                        </button>
                    </div>
                </div>
            </div>
            <section className="panel">
                {tasksQuery.isLoading ? (
                    <LoadingState label={t('common.loading')} />
                ) : tasksQuery.isError ? (
                    <ErrorState
                        message={t('common.error')}
                        retryLabel={t('common.retry')}
                        onRetry={() => tasksQuery.refetch()}
                    />
                ) : filtered.length === 0 ? (
                    <EmptyState>{t('tasks.empty')}</EmptyState>
                ) : (
                    <div className="task-table">
                        {filtered.map((task) => {
                            const progress = Math.max(0, Math.min(100, task.progress ?? 0));
                            const project = task.projectId ? projectMap.get(task.projectId) : undefined;
                            return (
                                <div key={task._id} className="task-card-row">
                                    <div className="task-card-main">
                                        <div className="task-card-title">
                                            {task.name}
                                            {task.marked ? <span className="badge">★</span> : null}
                                        </div>
                                        <div className="task-card-meta">
                                            {project ? <span className="chip chip-soft">{project.name}</span> : null}
                                            {(task.tags ?? []).map((tag) => (
                                                <span key={tag} className="chip">
                                                    {tag}
                                                </span>
                                            ))}
                                            <span className="muted">
                                                {t('dashboard.spent', { time: formatDuration(task.totalTime ?? 0) })}
                                            </span>
                                            {task.lastActiveTime ? (
                                                <span className="muted">
                                                    · {dayjs(task.lastActiveTime).format('YYYY-MM-DD HH:mm')}
                                                </span>
                                            ) : null}
                                        </div>
                                    </div>
                                    <div className="task-card-progress">
                                        <div className="progress-track">
                                            <div
                                                className={'progress-fill' + (progress >= 100 ? ' done' : '')}
                                                style={{ width: `${progress}%` }}
                                            />
                                        </div>
                                        <span className="progress-label">{progress >= 0 ? `${progress}%` : '-'}</span>
                                    </div>
                                    <div className="task-card-actions">
                                        {status === 'doing' ? (
                                            <button
                                                type="button"
                                                className="icon-btn"
                                                title={t('tasks.complete')}
                                                onClick={() => quickProgress(task, 100)}
                                            >
                                                <CheckCircle2 size={15} />
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                className="icon-btn"
                                                title={t('tasks.restart')}
                                                onClick={() => quickProgress(task, 0)}
                                            >
                                                <RotateCcw size={15} />
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            className="icon-btn"
                                            title={t('common.edit')}
                                            onClick={() => openEdit(task)}
                                        >
                                            <Pencil size={15} />
                                        </button>
                                        <button
                                            type="button"
                                            className="icon-btn danger"
                                            title={t('common.delete')}
                                            onClick={() => setDeleting(task)}
                                        >
                                            <Trash2 size={15} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            <Modal
                open={!!editing}
                title={t('tasks.editTitle')}
                onClose={() => {
                    setEditing(null);
                    setForm(null);
                }}
                footer={
                    <>
                        <button type="button" className="btn" onClick={() => setEditing(null)}>
                            {t('common.cancel')}
                        </button>
                        <button
                            type="button"
                            className="btn btn-primary"
                            disabled={updateMutation.isPending}
                            onClick={saveEdit}
                        >
                            {t('common.save')}
                        </button>
                    </>
                }
            >
                {form ? (
                    <div className="form-stack">
                        <label className="field">
                            <span>{t('goals.name')}</span>
                            <input
                                className="input"
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                            />
                        </label>
                        <div className="form-grid two">
                            <label className="field">
                                <span>{t('tasks.progress')}</span>
                                <input
                                    className="input"
                                    type="number"
                                    min={0}
                                    max={100}
                                    value={form.progress}
                                    onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })}
                                />
                            </label>
                            <label className="field">
                                <span>{t('tasks.estimatedTime')}</span>
                                <input
                                    className="input"
                                    type="number"
                                    min={0}
                                    value={form.estimatedTime}
                                    onChange={(e) => setForm({ ...form, estimatedTime: Number(e.target.value) })}
                                />
                            </label>
                        </div>
                        <label className="field">
                            <span>{t('tasks.tags')}</span>
                            <input
                                className="input"
                                value={form.tags}
                                placeholder={t('tasks.tagsPlaceholder')}
                                onChange={(e) => setForm({ ...form, tags: e.target.value })}
                            />
                        </label>
                        <label className="checkbox-field">
                            <input
                                type="checkbox"
                                checked={form.marked}
                                onChange={(e) => setForm({ ...form, marked: e.target.checked })}
                            />
                            <span>{t('tasks.marked')}</span>
                        </label>
                    </div>
                ) : null}
            </Modal>

            <Modal
                open={createOpen}
                title={t('tasks.createTitle')}
                onClose={() => setCreateOpen(false)}
                footer={
                    <>
                        <button type="button" className="btn" onClick={() => setCreateOpen(false)}>
                            {t('common.cancel')}
                        </button>
                        <button
                            type="button"
                            className="btn btn-primary"
                            disabled={createMutation.isPending}
                            onClick={submitCreate}
                        >
                            {t('common.save')}
                        </button>
                    </>
                }
            >
                <div className="form-stack">
                    <label className="field">
                        <span>{t('tasks.name')}</span>
                        <input
                            className="input"
                            value={createForm.name}
                            placeholder={t('tasks.namePlaceholder')}
                            autoFocus
                            onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') submitCreate();
                            }}
                        />
                    </label>
                    <div className="form-grid two">
                        <label className="field">
                            <span>{t('tasks.project')}</span>
                            <select
                                className="input"
                                value={createForm.projectId}
                                onChange={(e) =>
                                    setCreateForm({ ...createForm, projectId: e.target.value, versionId: '' })
                                }
                            >
                                <option value="">{t('tasks.projectPlaceholder')}</option>
                                {(projectsQuery.data ?? []).map((project) => (
                                    <option key={project._id} value={project._id}>
                                        {project.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="field">
                            <span>{t('tasks.version')}</span>
                            <select
                                className="input"
                                value={createForm.versionId}
                                disabled={!createForm.projectId || createVersions.length === 0}
                                onChange={(e) => setCreateForm({ ...createForm, versionId: e.target.value })}
                            >
                                <option value="">{t('tasks.versionPlaceholder')}</option>
                                {createVersions.map((version) => (
                                    <option key={version._id} value={version._id}>
                                        {version.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>
                    <div className="form-grid two">
                        <label className="field">
                            <span>{t('tasks.progress')}</span>
                            <input
                                className="input"
                                type="number"
                                min={0}
                                max={100}
                                value={createForm.progress}
                                onChange={(e) => setCreateForm({ ...createForm, progress: Number(e.target.value) })}
                            />
                        </label>
                        <label className="field">
                            <span>{t('tasks.estimatedTime')}</span>
                            <input
                                className="input"
                                type="number"
                                min={0}
                                value={createForm.estimatedTime}
                                onChange={(e) =>
                                    setCreateForm({ ...createForm, estimatedTime: Number(e.target.value) })
                                }
                            />
                        </label>
                    </div>
                    <label className="field">
                        <span>{t('tasks.tags')}</span>
                        <input
                            className="input"
                            value={createForm.tags}
                            placeholder={t('tasks.tagsPlaceholder')}
                            onChange={(e) => setCreateForm({ ...createForm, tags: e.target.value })}
                        />
                    </label>
                    <label className="checkbox-field">
                        <input
                            type="checkbox"
                            checked={createForm.marked}
                            onChange={(e) => setCreateForm({ ...createForm, marked: e.target.checked })}
                        />
                        <span>{t('tasks.marked')}</span>
                    </label>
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
                <p>{deleting ? t('tasks.deleteConfirm', { name: deleting.name }) : ''}</p>
            </Modal>
        </div>
    );
}
