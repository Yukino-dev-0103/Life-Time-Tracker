import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import dayjs from 'dayjs';
import { FileUp, RefreshCw, Save, Sparkles } from 'lucide-react';
import { fetchLogContent, importLogContent, writeLogContent } from '../api/client';
import { useToastStore } from '../stores/toastStore';
import { useT } from '../i18n/useT';
import AceEditor from '../components/ui/AceEditor';
import Modal from '../components/ui/Modal';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/StateViews';

interface LogPreview {
    lines: number;
    validLogs: number;
    classes: string[];
    tags: string[];
    projects: string[];
}

function parsePreview(content: string): LogPreview {
    const lines = content ? content.split(/\r?\n/).length : 0;
    const classes = new Set<string>();
    const tags = new Set<string>();
    const projects = new Set<string>();
    let validLogs = 0;
    for (const line of content.split(/\r?\n/)) {
        if (/^\s*\d{1,2}\s*[:：]\s*\d{1,2}/.test(line)) validLogs++;
        const classMatch = line.match(/\{([^}]+)\}/);
        if (classMatch)
            classMatch[1]
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
                .forEach((c) => classes.add(c));
        const tagMatch = line.match(/\[([^\]]+)\]/);
        if (tagMatch)
            tagMatch[1]
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
                .forEach((tag) => tags.add(tag));
        const projectMatch = line.match(/<([^>]+)>/);
        if (projectMatch) projects.add(projectMatch[1].trim());
    }
    return {
        lines,
        validLogs,
        classes: Array.from(classes),
        tags: Array.from(tags),
        projects: Array.from(projects)
    };
}

export default function LogEditor() {
    const t = useT();
    const params = useParams();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const pushToast = useToastStore((s) => s.pushToast);
    const date = params.date || dayjs().format('YYYY-MM-DD');
    const [content, setContent] = useState('');
    const [importOpen, setImportOpen] = useState(false);

    const contentQuery = useQuery({
        queryKey: ['log-content', date],
        queryFn: () => fetchLogContent(date),
        retry: false
    });

    useEffect(() => {
        if (contentQuery.data) {
            setContent(contentQuery.data.fileContent ?? '');
        }
    }, [contentQuery.data]);

    const preview = useMemo(() => parsePreview(content), [content]);

    const saveMutation = useMutation({
        mutationFn: () => writeLogContent(date, content),
        onSuccess: () => pushToast(t('editor.saved'), 'success'),
        onError: () => pushToast(t('editor.saveFailed'), 'error')
    });
    const importMutation = useMutation({
        mutationFn: () => importLogContent(date, content),
        onSuccess: () => {
            setImportOpen(false);
            queryClient.invalidateQueries({ queryKey: ['logs'] });
            queryClient.invalidateQueries({ queryKey: ['logs-page'] });
            queryClient.invalidateQueries({ queryKey: ['logs-timeline'] });
            queryClient.invalidateQueries({ queryKey: ['logs-sum-all'] });
            queryClient.invalidateQueries({ queryKey: ['tasks-recent'] });
            queryClient.invalidateQueries({ queryKey: ['processes'] });
            pushToast(t('editor.imported'), 'success');
        },
        onError: () => pushToast(t('editor.importFailed'), 'error')
    });

    const changeDate = (value: string) => {
        if (!value) return;
        navigate(`/logEditor/${value}`);
    };
    const insertTemplate = () => {
        const snippet = t('editor.templateSnippet');
        setContent((prev) => (prev ? `${prev.replace(/\s+$/, '')}\n${snippet}\n` : `${snippet}\n`));
    };

    return (
        <div className="page log-editor-page">
            <div className="page-header">
                <div>
                    <h1>{t('editor.title')}</h1>
                    <p className="muted">{date}</p>
                </div>
                <div className="header-actions">
                    <input
                        className="input date-input"
                        type="date"
                        value={date}
                        onChange={(e) => changeDate(e.target.value)}
                    />
                    <button type="button" className="btn" onClick={() => contentQuery.refetch()}>
                        <RefreshCw size={14} /> {t('editor.load')}
                    </button>
                    <button type="button" className="btn" onClick={insertTemplate}>
                        <Sparkles size={14} /> {t('editor.template')}
                    </button>
                    <button
                        type="button"
                        className="btn btn-primary"
                        disabled={saveMutation.isPending}
                        onClick={() => saveMutation.mutate()}
                    >
                        <Save size={14} /> {t('editor.save')}
                    </button>
                    <button type="button" className="btn" onClick={() => setImportOpen(true)}>
                        <FileUp size={14} /> {t('editor.import')}
                    </button>
                </div>
            </div>
            {contentQuery.isLoading ? (
                <section className="panel">
                    <LoadingState label={t('common.loading')} />
                </section>
            ) : contentQuery.isError ? (
                <section className="panel">
                    <ErrorState
                        message={t('editor.loadFailed')}
                        retryLabel={t('common.retry')}
                        onRetry={() => contentQuery.refetch()}
                    />
                </section>
            ) : (
                <div className="editor-layout">
                    <section className="panel editor-panel">
                        <AceEditor value={content} onChange={setContent} height={560} />
                    </section>
                    <aside className="panel preview-panel">
                        <div className="panel-header">
                            <h2>{t('editor.preview')}</h2>
                        </div>
                        <div className="preview-stats">
                            <div className="preview-stat">
                                <span>{t('editor.totalLines')}</span>
                                <strong>{preview.lines}</strong>
                            </div>
                            <div className="preview-stat">
                                <span>{t('editor.validLogs')}</span>
                                <strong>{preview.validLogs}</strong>
                            </div>
                        </div>
                        <PreviewGroup title={t('editor.classes')} items={preview.classes} />
                        <PreviewGroup title={t('editor.tags')} items={preview.tags} />
                        <PreviewGroup title={t('editor.projects')} items={preview.projects} />
                    </aside>
                </div>
            )}

            <Modal
                open={importOpen}
                title={t('common.confirm')}
                onClose={() => setImportOpen(false)}
                width={440}
                footer={
                    <>
                        <button type="button" className="btn" onClick={() => setImportOpen(false)}>
                            {t('common.cancel')}
                        </button>
                        <button
                            type="button"
                            className="btn btn-primary"
                            disabled={importMutation.isPending}
                            onClick={() => importMutation.mutate()}
                        >
                            {t('editor.import')}
                        </button>
                    </>
                }
            >
                <p>{t('editor.importConfirm', { date })}</p>
            </Modal>
        </div>
    );
}

function PreviewGroup({ title, items }: { title: string; items: string[] }) {
    return (
        <div className="preview-group">
            <div className="preview-group-title">{title}</div>
            {items.length ? (
                <div className="row-badges">
                    {items.map((item) => (
                        <span key={item} className="chip">
                            {item}
                        </span>
                    ))}
                </div>
            ) : (
                <span className="muted">-</span>
            )}
        </div>
    );
}
