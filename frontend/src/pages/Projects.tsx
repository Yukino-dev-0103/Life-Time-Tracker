import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { Clock3, FolderKanban, ListTodo, Plus, Search, Trash2 } from 'lucide-react';
import {
    ApiError,
    createProject,
    createTask,
    createVersion,
    deleteProject,
    deleteTask,
    deleteVersion,
    fetchProjects,
    type Project
} from '../api/client';
import { useAppStore } from '../stores/appStore';
import { useToastStore } from '../stores/toastStore';
import { useT } from '../i18n/useT';
import Modal from '../components/ui/Modal';
import ClassChips from '../components/ClassChips';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/StateViews';
import { formatDuration } from '../utils/format';

export default function Projects() {
    const t = useT();
    const queryClient = useQueryClient();
    const pushToast = useToastStore((s) => s.pushToast);
    const classes = useAppStore((s) => s.classes);
    const [keyword, setKeyword] = useState('');
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [deleting, setDeleting] = useState<Project | null>(null);
    const [createOpen, setCreateOpen] = useState(false);
    const [createName, setCreateName] = useState('');
    const [createClasses, setCreateClasses] = useState<string[]>([]);
    const [createTags, setCreateTags] = useState('');
    const classMap = useMemo(() => new Map(classes.map((c) => [c._id, c])), [classes]);

    const projectsQuery = useQuery({
        queryKey: ['projects'],
        queryFn: () => fetchProjects()
    });
    const deleteMutation = useMutation({
        mutationFn: (id: string) => deleteProject(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['projects'] });
            queryClient.invalidateQueries({ queryKey: ['projects-lite'] });
            queryClient.invalidateQueries({ queryKey: ['appInfo'] });
            queryClient.invalidateQueries({ queryKey: ['tasks-page'] });
            setDeleting(null);
            setSelectedId(null);
            pushToast(t('projects.deleted'), 'success');
        },
        onError: () => pushToast(t('projects.deleteFailed'), 'error')
    });
    const createMutation = useMutation({
        mutationFn: (data: { name: string; classes: string[]; tags: string[] }) =>
            createProject({
                name: data.name,
                classes: data.classes,
                tags: data.tags,
                progress: 0
            }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['projects'] });
            queryClient.invalidateQueries({ queryKey: ['projects-lite'] });
            queryClient.invalidateQueries({ queryKey: ['appInfo'] });
            setCreateOpen(false);
            setCreateName('');
            setCreateClasses([]);
            setCreateTags('');
            pushToast(t('projects.createSuccess'), 'success');
        },
        onError: (err) =>
            pushToast(
                err instanceof ApiError && err.status === 409 ? t('projects.nameExists') : t('projects.createFailed'),
                'error'
            )
    });

    const openCreate = () => {
        setCreateName('');
        setCreateClasses([]);
        setCreateTags('');
        setCreateOpen(true);
    };
    const submitCreate = () => {
        const name = createName.trim();
        if (!name) {
            pushToast(t('projects.nameRequired'), 'error');
            return;
        }
        const exists = (projectsQuery.data ?? []).some((p) => p.name.trim().toLowerCase() === name.toLowerCase());
        if (exists) {
            pushToast(t('projects.nameExists'), 'error');
            return;
        }
        createMutation.mutate({
            name,
            classes: createClasses,
            tags: createTags
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
        });
    };

    const selected = useMemo(
        () => (projectsQuery.data ?? []).find((p) => p._id === selectedId) ?? null,
        [projectsQuery.data, selectedId]
    );
    const projects = useMemo(() => {
        const list = projectsQuery.data ?? [];
        const q = keyword.trim().toLowerCase();
        if (!q) return list;
        return list.filter((p) => p.name.toLowerCase().includes(q));
    }, [projectsQuery.data, keyword]);

    return (
        <div className="page projects-page">
            <div className="page-header">
                <div>
                    <h1>{t('projects.title')}</h1>
                </div>
                <div className="header-actions">
                    <button type="button" className="btn btn-create" onClick={openCreate}>
                        <Plus size={14} /> {t('projects.new')}
                    </button>
                    <div className="search-box">
                        <Search size={14} />
                        <input
                            className="input search-input"
                            value={keyword}
                            placeholder={t('projects.searchPlaceholder')}
                            onChange={(e) => setKeyword(e.target.value)}
                        />
                    </div>
                </div>
            </div>
            {projectsQuery.isLoading ? (
                <section className="panel">
                    <LoadingState label={t('common.loading')} />
                </section>
            ) : projectsQuery.isError ? (
                <section className="panel">
                    <ErrorState
                        message={t('common.error')}
                        retryLabel={t('common.retry')}
                        onRetry={() => projectsQuery.refetch()}
                    />
                </section>
            ) : projects.length === 0 ? (
                <section className="panel">
                    <EmptyState>{t('projects.empty')}</EmptyState>
                </section>
            ) : (
                <div className="project-grid">
                    {projects.map((project) => (
                        <ProjectCard
                            key={project._id}
                            project={project}
                            classMap={classMap}
                            onOpen={() => setSelectedId(project._id)}
                            onDelete={() => setDeleting(project)}
                        />
                    ))}
                </div>
            )}

            <Modal
                open={!!selected}
                title={selected ? `${t('projects.detailTitle')} · ${selected.name}` : ''}
                onClose={() => setSelectedId(null)}
                width={640}
            >
                {selected ? <ProjectDetail project={selected} classMap={classMap} /> : null}
            </Modal>

            <Modal
                open={createOpen}
                title={t('projects.createTitle')}
                onClose={() => setCreateOpen(false)}
                width={520}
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
                        <span>{t('projects.name')}</span>
                        <input
                            className="input"
                            value={createName}
                            placeholder={t('projects.namePlaceholder')}
                            autoFocus
                            onChange={(e) => setCreateName(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') submitCreate();
                            }}
                        />
                    </label>
                    <div className="field">
                        <span>{t('projects.classes')}</span>
                        <ClassChips
                            selected={createClasses}
                            onToggle={(id) =>
                                setCreateClasses((prev) =>
                                    prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
                                )
                            }
                        />
                    </div>
                    <label className="field">
                        <span>{t('projects.tags')}</span>
                        <input
                            className="input"
                            value={createTags}
                            placeholder={t('projects.tagsPlaceholder')}
                            onChange={(e) => setCreateTags(e.target.value)}
                        />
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
                <p>{deleting ? t('projects.deleteConfirm', { name: deleting.name }) : ''}</p>
            </Modal>
        </div>
    );
}

function ProjectCard({
    project,
    classMap,
    onOpen,
    onDelete
}: {
    project: Project;
    classMap: Map<string, { _id: string; name: string; color?: string }>;
    onOpen: () => void;
    onDelete: () => void;
}) {
    const t = useT();
    const progress = Math.max(0, Math.min(100, project.progress ?? 0));
    return (
        <article className="project-card" onClick={onOpen}>
            <div className="project-card-head">
                <div className="project-card-title">
                    <FolderKanban size={16} />
                    <span>{project.name}</span>
                </div>
                <div className="project-card-actions">
                    <button
                        type="button"
                        className="icon-btn danger"
                        title={t('common.delete')}
                        onClick={(e) => {
                            e.stopPropagation();
                            onDelete();
                        }}
                    >
                        <Trash2 size={14} />
                    </button>
                </div>
            </div>
            <div className="project-card-badges">
                {(project.classes ?? []).map((clsId) => {
                    const cls = classMap.get(clsId);
                    return (
                        <span
                            key={clsId}
                            className="badge"
                            style={{ background: `${cls?.color || '#6366f1'}1a`, color: cls?.color || '#6366f1' }}
                        >
                            {cls?.name || clsId}
                        </span>
                    );
                })}
                {(project.tags ?? []).map((tag) => (
                    <span key={tag} className="chip chip-soft">
                        {tag}
                    </span>
                ))}
            </div>
            <div className="project-card-stats">
                <div className="project-stat">
                    <Clock3 size={13} />
                    <span>{formatDuration(project.totalTime ?? 0)}</span>
                </div>
                <div className="project-stat">
                    <ListTodo size={13} />
                    <span>
                        {project.taskCount ?? 0} {t('projects.taskCount')}
                    </span>
                </div>
                <div className="project-stat">
                    <span>
                        {project.versions?.length ?? 0} {t('projects.versions')}
                    </span>
                </div>
            </div>
            <div className="project-card-progress">
                <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${progress}%` }} />
                </div>
                <span className="progress-label">{progress}%</span>
            </div>
            <div className="project-card-meta">
                <span>
                    {t('projects.lastActive')}:{' '}
                    {project.lastActiveTime ? dayjs(project.lastActiveTime).format('YYYY-MM-DD HH:mm') : '-'}
                </span>
                <span>
                    {t('projects.created')}:{' '}
                    {project.createdTime ? dayjs(project.createdTime).format('YYYY-MM-DD') : '-'}
                </span>
            </div>
        </article>
    );
}

function ProjectDetail({
    project,
    classMap
}: {
    project: Project;
    classMap: Map<string, { _id: string; name: string; color?: string }>;
}) {
    const t = useT();
    const queryClient = useQueryClient();
    const pushToast = useToastStore((s) => s.pushToast);
    const [versionModalOpen, setVersionModalOpen] = useState(false);
    const [versionName, setVersionName] = useState('');
    const [taskModalOpen, setTaskModalOpen] = useState(false);
    const [taskName, setTaskName] = useState('');
    const [taskVersionId, setTaskVersionId] = useState('');
    const [taskProgress, setTaskProgress] = useState(0);
    const invalidate = () => {
        queryClient.invalidateQueries({ queryKey: ['projects'] });
        queryClient.invalidateQueries({ queryKey: ['projects-lite'] });
        queryClient.invalidateQueries({ queryKey: ['tasks-page'] });
        queryClient.invalidateQueries({ queryKey: ['tasks-recent'] });
        queryClient.invalidateQueries({ queryKey: ['appInfo'] });
    };
    const versionMutation = useMutation({
        mutationFn: (id: string) => deleteVersion(id),
        onSuccess: () => {
            invalidate();
            pushToast(t('common.deleted'), 'success');
        },
        onError: () => pushToast(t('common.error'), 'error')
    });
    const taskMutation = useMutation({
        mutationFn: (id: string) => deleteTask(id),
        onSuccess: () => {
            invalidate();
            pushToast(t('common.deleted'), 'success');
        },
        onError: () => pushToast(t('common.error'), 'error')
    });
    const createVersionMutation = useMutation({
        mutationFn: () =>
            createVersion({
                name: versionName.trim(),
                projectId: project._id,
                createTime: new Date().toISOString(),
                lastActiveTime: new Date().toISOString(),
                progress: 0
            }),
        onSuccess: () => {
            invalidate();
            setVersionModalOpen(false);
            setVersionName('');
            pushToast(t('common.saved'), 'success');
        },
        onError: () => pushToast(t('common.error'), 'error')
    });
    const createTaskMutation = useMutation({
        mutationFn: () =>
            createTask({
                name: taskName.trim(),
                projectId: project._id,
                versionId: taskVersionId || undefined,
                progress: Number(taskProgress) || 0,
                children: [],
                tags: [],
                createTime: new Date().toISOString(),
                lastActiveTime: new Date().toISOString()
            }),
        onSuccess: () => {
            invalidate();
            setTaskModalOpen(false);
            setTaskName('');
            setTaskVersionId('');
            setTaskProgress(0);
            pushToast(t('common.saved'), 'success');
        },
        onError: () => pushToast(t('common.error'), 'error')
    });
    return (
        <div className="project-detail">
            <div className="project-detail-section">
                <div className="section-head">
                    <h4>{t('projects.versions')}</h4>
                    <button type="button" className="btn btn-sm" onClick={() => setVersionModalOpen(true)}>
                        <Plus size={13} /> {t('projects.newVersion')}
                    </button>
                </div>
                {project.versions?.length ? (
                    <ul className="detail-list">
                        {project.versions.map((version) => (
                            <li key={version._id}>
                                <span className="detail-list-title">{version.name}</span>
                                <span className="muted">
                                    {version.lastActiveTime
                                        ? dayjs(version.lastActiveTime).format('YYYY-MM-DD HH:mm')
                                        : '-'}
                                </span>
                                <span className="muted">
                                    {' '}
                                    · {version.totalTime !== undefined ? formatDuration(version.totalTime) : ''}
                                </span>
                                <button
                                    type="button"
                                    className="icon-btn danger detail-action"
                                    title={t('common.delete')}
                                    onClick={() => versionMutation.mutate(version._id)}
                                >
                                    <Trash2 size={13} />
                                </button>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="muted">{t('projects.noVersions')}</p>
                )}
            </div>
            <div className="project-detail-section">
                <div className="section-head">
                    <h4>{t('projects.lastTasks')}</h4>
                    <button type="button" className="btn btn-sm" onClick={() => setTaskModalOpen(true)}>
                        <Plus size={13} /> {t('projects.newTask')}
                    </button>
                </div>
                {project.lastTasks?.length ? (
                    <ul className="detail-list">
                        {project.lastTasks.map((task) => (
                            <li key={task._id}>
                                <span className="detail-list-title">{task.name}</span>
                                <span className="badge">{task.progress ?? 0}%</span>
                                <span className="muted">
                                    {task.lastActiveTime ? dayjs(task.lastActiveTime).format('YYYY-MM-DD HH:mm') : '-'}
                                </span>
                                <button
                                    type="button"
                                    className="icon-btn danger detail-action"
                                    title={t('common.delete')}
                                    onClick={() => taskMutation.mutate(task._id)}
                                >
                                    <Trash2 size={13} />
                                </button>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="muted">{t('common.noData')}</p>
                )}
            </div>
            <div className="project-card-badges">
                {(project.classes ?? []).map((clsId) => {
                    const cls = classMap.get(clsId);
                    return (
                        <span
                            key={clsId}
                            className="badge"
                            style={{ background: `${cls?.color || '#6366f1'}1a`, color: cls?.color || '#6366f1' }}
                        >
                            {cls?.name || clsId}
                        </span>
                    );
                })}
            </div>
            <Modal
                open={versionModalOpen}
                title={t('projects.newVersion')}
                onClose={() => setVersionModalOpen(false)}
                width={420}
                footer={
                    <>
                        <button type="button" className="btn" onClick={() => setVersionModalOpen(false)}>
                            {t('common.cancel')}
                        </button>
                        <button
                            type="button"
                            className="btn btn-primary"
                            disabled={!versionName.trim() || createVersionMutation.isPending}
                            onClick={() => createVersionMutation.mutate()}
                        >
                            {t('common.save')}
                        </button>
                    </>
                }
            >
                <label className="field">
                    <span>{t('projects.versionName')}</span>
                    <input
                        className="input"
                        autoFocus
                        value={versionName}
                        onChange={(e) => setVersionName(e.target.value)}
                    />
                </label>
            </Modal>
            <Modal
                open={taskModalOpen}
                title={t('projects.newTask')}
                onClose={() => setTaskModalOpen(false)}
                width={460}
                footer={
                    <>
                        <button type="button" className="btn" onClick={() => setTaskModalOpen(false)}>
                            {t('common.cancel')}
                        </button>
                        <button
                            type="button"
                            className="btn btn-primary"
                            disabled={!taskName.trim() || createTaskMutation.isPending}
                            onClick={() => createTaskMutation.mutate()}
                        >
                            {t('common.save')}
                        </button>
                    </>
                }
            >
                <div className="form-stack">
                    <label className="field">
                        <span>{t('projects.taskName')}</span>
                        <input
                            className="input"
                            autoFocus
                            value={taskName}
                            onChange={(e) => setTaskName(e.target.value)}
                        />
                    </label>
                    <div className="form-grid two">
                        <label className="field">
                            <span>{t('projects.versions')}</span>
                            <select
                                className="input"
                                value={taskVersionId}
                                onChange={(e) => setTaskVersionId(e.target.value)}
                            >
                                <option value="">{t('projects.noVersion')}</option>
                                {(project.versions ?? []).map((v) => (
                                    <option key={v._id} value={v._id}>
                                        {v.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="field">
                            <span>{t('tasks.progress')}</span>
                            <input
                                className="input"
                                type="number"
                                min={0}
                                max={100}
                                value={taskProgress}
                                onChange={(e) => setTaskProgress(Number(e.target.value))}
                            />
                        </label>
                    </div>
                </div>
            </Modal>
        </div>
    );
}
