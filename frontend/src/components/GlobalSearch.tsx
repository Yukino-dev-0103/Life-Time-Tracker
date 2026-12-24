import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { FileText, FolderKanban, ListTodo, Search, X } from 'lucide-react';
import { fetchLogs, fetchProjects, fetchTasks } from '../api/client';
import { useT } from '../i18n/useT';

export default function GlobalSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
    const t = useT();
    const navigate = useNavigate();
    const [query, setQuery] = useState('');
    const logsQuery = useQuery({
        queryKey: ['search-logs'],
        queryFn: () => fetchLogs({ limit: 200, populate: true, sort: 'start:-1' }),
        enabled: open
    });
    const projectsQuery = useQuery({ queryKey: ['search-projects'], queryFn: () => fetchProjects(), enabled: open });
    const tasksQuery = useQuery({
        queryKey: ['search-tasks'],
        queryFn: () => fetchTasks({ parent: 'null', limit: 200 }),
        enabled: open
    });
    useEffect(() => {
        if (!open) {
            setQuery('');
            return;
        }
        const handler = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [open, onClose]);

    const q = query.trim().toLowerCase();
    const logs = useMemo(
        () =>
            q
                ? (logsQuery.data ?? [])
                      .filter((l) =>
                          (l.origin + ' ' + (l.content || '') + ' ' + (l.tags ?? []).join(' '))
                              .toLowerCase()
                              .includes(q)
                      )
                      .slice(0, 6)
                : [],
        [logsQuery.data, q]
    );
    const projects = useMemo(
        () => (q ? (projectsQuery.data ?? []).filter((p) => p.name.toLowerCase().includes(q)).slice(0, 5) : []),
        [projectsQuery.data, q]
    );
    const tasks = useMemo(
        () => (q ? (tasksQuery.data ?? []).filter((task) => task.name.toLowerCase().includes(q)).slice(0, 5) : []),
        [tasksQuery.data, q]
    );
    const go = (path: string) => {
        onClose();
        navigate(path);
    };

    if (!open) return null;
    return (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div
                className="modal search-modal"
                style={{ width: 620 }}
                role="dialog"
                aria-modal="true"
                aria-label={t('search.title')}
            >
                <div className="search-modal-head">
                    <Search size={16} />
                    <input
                        autoFocus
                        className="search-modal-input"
                        value={query}
                        placeholder={t('search.placeholder')}
                        onChange={(e) => setQuery(e.target.value)}
                    />
                    <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
                        <X size={15} />
                    </button>
                </div>
                <div className="search-modal-body">
                    {!q ? (
                        <div className="state-view state-empty">{t('search.hint')}</div>
                    ) : !logs.length && !projects.length && !tasks.length ? (
                        <div className="state-view state-empty">{t('search.noResults')}</div>
                    ) : (
                        <>
                            {projects.length ? (
                                <div className="search-group">
                                    <div className="search-group-title">
                                        <FolderKanban size={13} /> {t('search.projects')}
                                    </div>
                                    {projects.map((p) => (
                                        <button
                                            key={p._id}
                                            type="button"
                                            className="search-result"
                                            onClick={() => go('/projects')}
                                        >
                                            <span>{p.name}</span>
                                            <span className="muted">{p._id}</span>
                                        </button>
                                    ))}
                                </div>
                            ) : null}
                            {tasks.length ? (
                                <div className="search-group">
                                    <div className="search-group-title">
                                        <ListTodo size={13} /> {t('search.tasks')}
                                    </div>
                                    {tasks.map((task) => (
                                        <button
                                            key={task._id}
                                            type="button"
                                            className="search-result"
                                            onClick={() => go('/tasks')}
                                        >
                                            <span>{task.name}</span>
                                            <span className="muted">{task.progress ?? 0}%</span>
                                        </button>
                                    ))}
                                </div>
                            ) : null}
                            {logs.length ? (
                                <div className="search-group">
                                    <div className="search-group-title">
                                        <FileText size={13} /> {t('search.logs')}
                                    </div>
                                    {logs.map((log) => (
                                        <button
                                            key={log._id}
                                            type="button"
                                            className="search-result"
                                            onClick={() => go(`/logEditor/${dayjs(log.start).format('YYYY-MM-DD')}`)}
                                        >
                                            <span>{log.origin}</span>
                                            <span className="muted">{dayjs(log.start).format('YYYY-MM-DD HH:mm')}</span>
                                        </button>
                                    ))}
                                </div>
                            ) : null}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
