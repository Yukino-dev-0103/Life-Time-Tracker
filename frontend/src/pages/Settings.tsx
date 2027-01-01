import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, CircleDot, ImagePlus, Save, Trash2, X } from 'lucide-react';
import {
    deleteClass,
    fetchClasses,
    fetchSettings,
    saveSettings,
    updateClass,
    type AppSettings,
    type LogClass
} from '../api/client';
import { useAppStore } from '../stores/appStore';
import { useToastStore } from '../stores/toastStore';
import { useT } from '../i18n/useT';
import { CLASS_ICON_OPTIONS, defaultClassIconKey, normalizeIconKey, resolveClassIcon } from '../utils/classIcon';
import Modal from '../components/ui/Modal';
import { ErrorState, LoadingState } from '../components/ui/StateViews';

interface SettingsForm {
    name: string;
    birthday: string;
    startDate: string;
    logDir: string;
    serverPort: number;
    energy: number;
    sleepValue: number;
    normalCost: number;
    backgroundImage: string;
    logoImage: string;
    editorFontSize: number;
    editorLineHeight: number;
    editorLetterSpacing: number;
    [key: string]: unknown;
}

const MAX_BG_IMAGE_SIZE = 4 * 1024 * 1024;

type TabKey = 'app' | 'energy' | 'classes';

export default function Settings() {
    const t = useT();
    const [tab, setTab] = useState<TabKey>('app');
    const queryClient = useQueryClient();
    const setSettings = useAppStore((s) => s.setSettings);
    const setClasses = useAppStore((s) => s.setClasses);
    const pushToast = useToastStore((s) => s.pushToast);
    const settingsQuery = useQuery({ queryKey: ['settings'], queryFn: fetchSettings });
    const classesQuery = useQuery({ queryKey: ['classes'], queryFn: fetchClasses });
    const [form, setForm] = useState<SettingsForm | null>(null);

    useEffect(() => {
        if (settingsQuery.data) {
            setForm({
                ...settingsQuery.data,
                name: String(settingsQuery.data.name ?? ''),
                birthday: String(settingsQuery.data.birthday ?? ''),
                startDate: String(settingsQuery.data.startDate ?? ''),
                logDir: String(settingsQuery.data.logDir ?? ''),
                serverPort: Number(settingsQuery.data.serverPort ?? 24763),
                energy: Number(settingsQuery.data.energy ?? 100),
                sleepValue: Number(settingsQuery.data.sleepValue ?? 10),
                normalCost: Number(settingsQuery.data.normalCost ?? -4),
                backgroundImage: String(settingsQuery.data.backgroundImage ?? ''),
                logoImage: String(settingsQuery.data.logoImage ?? ''),
                editorFontSize: Number(settingsQuery.data.editorFontSize ?? 13),
                editorLineHeight: Number(settingsQuery.data.editorLineHeight ?? 15),
                editorLetterSpacing: Number(settingsQuery.data.editorLetterSpacing ?? 0)
            });
        }
    }, [settingsQuery.data]);

    useEffect(() => {
        if (classesQuery.data) setClasses(classesQuery.data);
    }, [classesQuery.data, setClasses]);

    const saveMutation = useMutation({
        mutationFn: (data: SettingsForm) => saveSettings(data),
        onSuccess: (_res, data) => {
            setSettings(data as AppSettings);
            queryClient.invalidateQueries({ queryKey: ['settings'] });
            pushToast(t('settings.saved'), 'success');
        },
        onError: () => pushToast(t('settings.saveFailed'), 'error')
    });

    const updateField = (key: keyof SettingsForm, value: string | number) =>
        setForm((prev) => (prev ? { ...prev, [key]: value } : prev));

    return (
        <div className="page settings-page">
            <div className="page-header">
                <div>
                    <h1>{t('settings.title')}</h1>
                </div>
            </div>
            <section className="panel">
                <div className="tabs">
                    <button
                        type="button"
                        className={'tab-btn' + (tab === 'app' ? ' active' : '')}
                        onClick={() => setTab('app')}
                    >
                        {t('settings.tab.app')}
                    </button>
                    <button
                        type="button"
                        className={'tab-btn' + (tab === 'energy' ? ' active' : '')}
                        onClick={() => setTab('energy')}
                    >
                        {t('settings.tab.energy')}
                    </button>
                    <button
                        type="button"
                        className={'tab-btn' + (tab === 'classes' ? ' active' : '')}
                        onClick={() => setTab('classes')}
                    >
                        {t('settings.tab.classes')}
                    </button>
                </div>
                <div className="settings-body">
                    {tab === 'classes' ? (
                        <ClassesSettings
                            classes={classesQuery.data ?? []}
                            loading={classesQuery.isLoading}
                            error={classesQuery.error}
                            onRetry={() => classesQuery.refetch()}
                        />
                    ) : settingsQuery.isLoading || !form ? (
                        <LoadingState label={t('common.loading')} />
                    ) : settingsQuery.isError ? (
                        <ErrorState
                            message={t('common.error')}
                            retryLabel={t('common.retry')}
                            onRetry={() => settingsQuery.refetch()}
                        />
                    ) : tab === 'app' ? (
                        <ApplicationSettings form={form} updateField={updateField} />
                    ) : (
                        <EnergySettings form={form} updateField={updateField} />
                    )}
                </div>
                {tab !== 'classes' && form ? (
                    <div className="form-actions">
                        <button
                            type="button"
                            className="btn btn-primary"
                            disabled={saveMutation.isPending}
                            onClick={() => saveMutation.mutate(form)}
                        >
                            <Save size={14} />
                            {saveMutation.isPending ? t('settings.saving') : t('settings.save')}
                        </button>
                    </div>
                ) : null}
            </section>
        </div>
    );
}

function ApplicationSettings({
    form,
    updateField
}: {
    form: SettingsForm;
    updateField: (key: keyof SettingsForm, value: string | number) => void;
}) {
    const t = useT();
    const pushToast = useToastStore((s) => s.pushToast);

    const onPickImage = (e: ChangeEvent<HTMLInputElement>, field: 'backgroundImage' | 'logoImage') => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            pushToast(t('settings.backgroundImageInvalid'), 'error');
            return;
        }
        if (file.size > MAX_BG_IMAGE_SIZE) {
            pushToast(t('settings.backgroundImageTooLarge', { size: '4MB' }), 'error');
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === 'string') updateField(field, reader.result);
        };
        reader.onerror = () => pushToast(t('settings.backgroundImageInvalid'), 'error');
        reader.readAsDataURL(file);
    };

    const backgroundImage = form.backgroundImage.trim();
    const previewUrl = backgroundImage.replace(/["\\\r\n]/g, (ch) => encodeURIComponent(ch));
    const logoImage = form.logoImage.trim();
    const logoPreviewUrl = logoImage.replace(/["\\\r\n]/g, (ch) => encodeURIComponent(ch));

    return (
        <>
            <div className="settings-section">
                <h2>{t('settings.basic')}</h2>
                <div className="form-grid">
                    <label className="field">
                        <span>{t('settings.name')}</span>
                        <input
                            className="input"
                            value={form.name}
                            placeholder={t('settings.namePlaceholder')}
                            onChange={(e) => updateField('name', e.target.value)}
                        />
                    </label>
                    <label className="field">
                        <span>{t('settings.birthday')}</span>
                        <input
                            className="input"
                            value={form.birthday}
                            placeholder={t('settings.birthdayPlaceholder')}
                            onChange={(e) => updateField('birthday', e.target.value)}
                        />
                        <span className="field-help">{t('settings.birthdayHelp')}</span>
                    </label>
                    <label className="field">
                        <span>{t('settings.startDate')}</span>
                        <input
                            className="input"
                            value={form.startDate}
                            placeholder={t('settings.birthdayPlaceholder')}
                            onChange={(e) => updateField('startDate', e.target.value)}
                        />
                        <span className="field-help">{t('settings.startDateHelp')}</span>
                    </label>
                    <label className="field">
                        <span>{t('settings.logDir')}</span>
                        <input
                            className="input"
                            value={form.logDir}
                            placeholder={t('settings.logDirPlaceholder')}
                            onChange={(e) => updateField('logDir', e.target.value)}
                        />
                        <span className="field-help">{t('settings.logDirHelp')}</span>
                    </label>
                    <label className="field">
                        <span>{t('settings.serverPort')}</span>
                        <input
                            className="input"
                            type="number"
                            value={form.serverPort}
                            onChange={(e) => updateField('serverPort', Number(e.target.value))}
                        />
                        <span className="field-help">{t('settings.serverPortHelp')}</span>
                    </label>
                </div>
            </div>
            <div className="settings-section">
                <h2>{t('settings.appearance')}</h2>
                <div className="form-grid">
                    <label className="field">
                        <span>{t('settings.backgroundImage')}</span>
                        <input
                            className="input"
                            value={form.backgroundImage.startsWith('data:') ? '' : form.backgroundImage}
                            placeholder={
                                form.backgroundImage.startsWith('data:')
                                    ? t('settings.backgroundImageLocalSelected')
                                    : t('settings.backgroundImagePlaceholder')
                            }
                            onChange={(e) => updateField('backgroundImage', e.target.value)}
                        />
                        <span className="field-help">{t('settings.backgroundImageHelp')}</span>
                    </label>
                    <div className="field">
                        <span>{t('settings.backgroundImageLocal')}</span>
                        <div className="image-picker-row">
                            <label className="btn file-picker-btn">
                                <ImagePlus size={14} />
                                {t('settings.chooseImage')}
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => onPickImage(e, 'backgroundImage')}
                                />
                            </label>
                            <button
                                type="button"
                                className="btn btn-ghost"
                                disabled={!form.backgroundImage}
                                onClick={() => updateField('backgroundImage', '')}
                            >
                                <X size={14} />
                                {t('settings.clearImage')}
                            </button>
                        </div>
                        <span className="field-help">{t('settings.backgroundImageLocalHelp', { size: '4MB' })}</span>
                    </div>
                </div>
                {backgroundImage ? (
                    <div className="bg-preview">
                        <div className="bg-preview-label">{t('settings.backgroundImagePreview')}</div>
                        <div className="bg-preview-stage" style={{ backgroundImage: `url("${previewUrl}")` }} />
                    </div>
                ) : null}
                <div className="form-grid appearance-row">
                    <label className="field">
                        <span>{t('settings.logoImage')}</span>
                        <input
                            className="input"
                            value={form.logoImage.startsWith('data:') ? '' : form.logoImage}
                            placeholder={
                                form.logoImage.startsWith('data:')
                                    ? t('settings.logoImageLocalSelected')
                                    : t('settings.logoImagePlaceholder')
                            }
                            onChange={(e) => updateField('logoImage', e.target.value)}
                        />
                        <span className="field-help">{t('settings.logoImageHelp')}</span>
                    </label>
                    <div className="field">
                        <span>{t('settings.logoImageLocal')}</span>
                        <div className="image-picker-row">
                            <label className="btn file-picker-btn">
                                <ImagePlus size={14} />
                                {t('settings.chooseImage')}
                                <input type="file" accept="image/*" onChange={(e) => onPickImage(e, 'logoImage')} />
                            </label>
                            <button
                                type="button"
                                className="btn btn-ghost"
                                disabled={!form.logoImage}
                                onClick={() => updateField('logoImage', '')}
                            >
                                <X size={14} />
                                {t('settings.clearImage')}
                            </button>
                        </div>
                        <span className="field-help">{t('settings.logoImageLocalHelp', { size: '4MB' })}</span>
                    </div>
                </div>
                {logoImage ? (
                    <div className="bg-preview">
                        <div className="bg-preview-label">{t('settings.logoImagePreview')}</div>
                        <div className="logo-preview-stage">
                            <div className="brand-mark has-image">
                                <img src={logoPreviewUrl} alt="" />
                            </div>
                        </div>
                    </div>
                ) : null}
            </div>
            <div className="settings-section">
                <h2>{t('settings.editorTitle')}</h2>
                <div className="form-grid">
                    <label className="field">
                        <span>{t('settings.editorFontSize')}</span>
                        <input
                            className="input"
                            type="number"
                            min={10}
                            max={32}
                            step={1}
                            value={form.editorFontSize}
                            onChange={(e) => {
                                const next = Number(e.target.value);
                                const autoLine = Math.ceil(form.editorFontSize * 1.15);
                                updateField('editorFontSize', next);
                                if (form.editorLineHeight === autoLine && Number.isFinite(next)) {
                                    updateField('editorLineHeight', Math.ceil(next * 1.15));
                                }
                            }}
                        />
                        <span className="field-help">{t('settings.editorFontSizeHelp')}</span>
                    </label>
                    <label className="field">
                        <span>{t('settings.editorLineHeight')}</span>
                        <input
                            className="input"
                            type="number"
                            min={12}
                            max={64}
                            step={1}
                            value={form.editorLineHeight}
                            onChange={(e) => updateField('editorLineHeight', Number(e.target.value))}
                        />
                        <span className="field-help">{t('settings.editorLineHeightHelp')}</span>
                    </label>
                    <label className="field">
                        <span>{t('settings.editorLetterSpacing')}</span>
                        <input
                            className="input"
                            type="number"
                            min={0}
                            max={8}
                            step={0.5}
                            value={form.editorLetterSpacing}
                            onChange={(e) => updateField('editorLetterSpacing', Number(e.target.value))}
                        />
                        <span className="field-help">{t('settings.editorLetterSpacingHelp')}</span>
                    </label>
                </div>
            </div>
        </>
    );
}

function EnergySettings({
    form,
    updateField
}: {
    form: SettingsForm;
    updateField: (key: keyof SettingsForm, value: string | number) => void;
}) {
    const t = useT();
    return (
        <div className="settings-section">
            <h2>{t('settings.energyTitle')}</h2>
            <div className="form-grid">
                <label className="field">
                    <span>{t('settings.energy')}</span>
                    <input
                        className="input"
                        type="number"
                        value={form.energy}
                        onChange={(e) => updateField('energy', Number(e.target.value))}
                    />
                    <div className="progress-track energy-track">
                        <div
                            className="progress-fill"
                            style={{ width: `${Math.max(0, Math.min(100, form.energy))}%` }}
                        />
                    </div>
                </label>
                <label className="field">
                    <span>{t('settings.sleepValue')}</span>
                    <input
                        className="input"
                        type="number"
                        value={form.sleepValue}
                        onChange={(e) => updateField('sleepValue', Number(e.target.value))}
                    />
                </label>
                <label className="field">
                    <span>{t('settings.normalCost')}</span>
                    <input
                        className="input"
                        type="number"
                        value={form.normalCost}
                        onChange={(e) => updateField('normalCost', Number(e.target.value))}
                    />
                </label>
            </div>
        </div>
    );
}

function ClassesSettings({
    classes,
    loading,
    error,
    onRetry
}: {
    classes: LogClass[];
    loading: boolean;
    error: unknown;
    onRetry: () => void;
}) {
    const t = useT();
    const language = useAppStore((s) => s.language);
    const queryClient = useQueryClient();
    const setClasses = useAppStore((s) => s.setClasses);
    const pushToast = useToastStore((s) => s.pushToast);
    const [editing, setEditing] = useState<Record<string, Partial<LogClass>>>({});
    const [deleting, setDeleting] = useState<LogClass | null>(null);

    const updateMutation = useMutation({
        mutationFn: (cls: LogClass) => {
            const patch = editing[cls._id] ?? {};
            const payload: Partial<LogClass> = {
                _id: cls._id,
                name: patch.name ?? cls.name,
                color: patch.color ?? cls.color
            };
            if (patch.icon !== undefined) payload.icon = patch.icon;
            return updateClass(cls._id, payload);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['classes'] });
            setEditing({});
            pushToast(t('settings.classUpdated'), 'success');
        },
        onError: () => pushToast(t('common.error'), 'error')
    });
    const deleteMutation = useMutation({
        mutationFn: (id: string) => deleteClass(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['classes'] });
            setDeleting(null);
            pushToast(t('settings.classDeleted'), 'success');
        },
        onError: () => pushToast(t('common.error'), 'error')
    });

    const rows = useMemo(() => classes ?? [], [classes]);

    if (loading) return <LoadingState label={t('common.loading')} />;
    if (error) return <ErrorState message={t('common.error')} retryLabel={t('common.retry')} onRetry={onRetry} />;

    return (
        <div className="settings-section">
            <h2>{t('settings.classesTitle')}</h2>
            <p className="muted class-hint">{t('settings.classesHint')}</p>
            <div className="classes-list">
                {rows.map((cls) => {
                    const patch = editing[cls._id] ?? {};
                    const name = patch.name ?? cls.name;
                    const color = patch.color ?? cls.color ?? '#6366f1';
                    const changed = editing[cls._id] !== undefined;
                    const iconValue =
                        patch.icon !== undefined
                            ? (normalizeIconKey(patch.icon) ?? '')
                            : (normalizeIconKey(cls.icon) ?? defaultClassIconKey(cls) ?? '');
                    const resolved = resolveClassIcon({
                        _id: cls._id,
                        name,
                        color,
                        icon: patch.icon !== undefined ? patch.icon : cls.icon
                    });
                    const Icon = resolved?.Icon ?? CircleDot;
                    return (
                        <div key={cls._id} className="class-edit-row">
                            <span className="badge mono">{cls._id}</span>
                            <input
                                className="input"
                                value={name}
                                onChange={(e) =>
                                    setEditing((prev) => ({
                                        ...prev,
                                        [cls._id]: { ...prev[cls._id], name: e.target.value }
                                    }))
                                }
                            />
                            <input
                                type="color"
                                className="color-input"
                                value={color}
                                onChange={(e) =>
                                    setEditing((prev) => ({
                                        ...prev,
                                        [cls._id]: { ...prev[cls._id], color: e.target.value }
                                    }))
                                }
                            />
                            <span className="muted mono">{color}</span>
                            <span className="class-icon-cell">
                                <span className="class-icon-dot" style={{ background: color }}>
                                    <Icon size={13} color="#fff" strokeWidth={2.2} />
                                </span>
                                <select
                                    className="input class-icon-select"
                                    title={t('settings.classIcon')}
                                    value={iconValue}
                                    onChange={(e) =>
                                        setEditing((prev) => ({
                                            ...prev,
                                            [cls._id]: { ...prev[cls._id], icon: e.target.value }
                                        }))
                                    }
                                >
                                    <option value="">{t('settings.classIconDefault')}</option>
                                    {CLASS_ICON_OPTIONS.map((option) => (
                                        <option key={option.key} value={option.key}>
                                            {language === 'zh' ? option.zh : option.en}
                                        </option>
                                    ))}
                                </select>
                            </span>
                            <button
                                type="button"
                                className="btn btn-sm btn-ghost"
                                disabled={!changed || updateMutation.isPending}
                                onClick={() => updateMutation.mutate(cls)}
                            >
                                <Check size={13} /> {t('common.save')}
                            </button>
                            <button
                                type="button"
                                className="btn btn-sm btn-danger-ghost"
                                onClick={() => setDeleting(cls)}
                            >
                                <Trash2 size={13} /> {t('common.delete')}
                            </button>
                        </div>
                    );
                })}
            </div>
            <Modal
                open={!!deleting}
                title={t('common.confirm')}
                onClose={() => setDeleting(null)}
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
                <p>{deleting ? t('settings.deleteClassConfirm', { name: deleting.name }) : ''}</p>
            </Modal>
        </div>
    );
}
