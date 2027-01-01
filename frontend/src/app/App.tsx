import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { HashRouter, Link, NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
    ALargeSmall,
    BarChart3,
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    Copy,
    Droplets,
    FileCheck2,
    FlaskConical,
    FolderKanban,
    HeartPulse,
    LayoutDashboard,
    ListTodo,
    Minus,
    PenLine,
    Search,
    HelpCircle,
    Repeat,
    ScrollText,
    Settings as SettingsIcon,
    Square,
    Target,
    X
} from 'lucide-react';
const Dashboard = lazy(() => import('../pages/Dashboard'));
const Logs = lazy(() => import('../pages/Logs'));
const Settings = lazy(() => import('../pages/Settings'));
const Goals = lazy(() => import('../pages/Goals'));
const Tasks = lazy(() => import('../pages/Tasks'));
const Projects = lazy(() => import('../pages/Projects'));
const LogEditor = lazy(() => import('../pages/LogEditor'));
const Affects = lazy(() => import('../pages/Affects'));
const Calendar = lazy(() => import('../pages/Calendar'));
const Routine = lazy(() => import('../pages/Routine'));
const Lab = lazy(() => import('../pages/Lab'));
const LogCheck = lazy(() => import('../pages/LogCheck'));
const Reports = lazy(() => import('../pages/Reports'));
import Placeholder from '../pages/Placeholder';
import LanguageSwitcher from '../components/LanguageSwitcher';
import ToastHost from '../components/ui/ToastHost';
import GlobalSearch from '../components/GlobalSearch';
import HelpModal from '../components/HelpModal';
import QuickCapture from '../components/QuickCapture';
import StopTimer from '../components/StopTimer';
import { LoadingState } from '../components/ui/StateViews';
import { useT } from '../i18n/useT';
import { useAppStore } from '../stores/appStore';
import { useToastStore } from '../stores/toastStore';
import { fetchAppInfo, fetchClasses, fetchLogsAggregate, fetchSettings, saveSettings } from '../api/client';
import type { AppSettings } from '../api/client';
import {
    closeWindow,
    focusWindow,
    isNw,
    isWindowMaximized,
    minimizeWindow,
    openQuickCapturePopup,
    openStopTimerPopup,
    registerGlobalShortcut,
    subscribeWindowStateChange,
    toggleMaximizeWindow
} from '../platform/nw';
import { subscribeDataChanged } from '../utils/crossWindow';
import { readActiveTimer } from '../utils/quickTimer';
import { formatDuration } from '../utils/format';

const navItems = [
    { path: '/dashboard', key: 'nav.dashboard', icon: LayoutDashboard },
    { path: '/reports', key: 'nav.reports', icon: BarChart3 },
    { path: '/logs', key: 'nav.logs', icon: ScrollText },
    { path: '/projects', key: 'nav.projects', icon: FolderKanban },
    { path: '/tasks', key: 'nav.tasks', icon: ListTodo },
    { path: '/logEditor', key: 'nav.editor', icon: PenLine },
    { path: '/affects', key: 'nav.affects', icon: HeartPulse },
    { path: '/goals', key: 'nav.goals', icon: Target },
    { path: '/calendar', key: 'nav.calendar', icon: CalendarDays },
    { path: '/routine', key: 'nav.routine', icon: Repeat },
    { path: '/lab', key: 'nav.lab', icon: FlaskConical },
    { path: '/logCheck', key: 'nav.logCheck', icon: FileCheck2 },
    { path: '/settings', key: 'nav.settings', icon: SettingsIcon }
];

export default function App() {
    return (
        <HashRouter>
            <Shell />
        </HashRouter>
    );
}

function Shell() {
    const t = useT();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const setSettings = useAppStore((s) => s.setSettings);
    const setClasses = useAppStore((s) => s.setClasses);
    const language = useAppStore((s) => s.language);
    const settings = useAppStore((s) => s.settings);
    const backgroundImage = settings?.backgroundImage;
    const logoImage = settings?.logoImage;
    const pushToast = useToastStore((s) => s.pushToast);
    const [searchOpen, setSearchOpen] = useState(false);
    const [helpOpen, setHelpOpen] = useState(false);
    const [quickOpen, setQuickOpen] = useState(false);
    const [stopOpen, setStopOpen] = useState(false);
    const [logoFailed, setLogoFailed] = useState(false);
    const [openTuner, setOpenTuner] = useState<'font' | 'blur' | null>(null);
    const [maximized, setMaximized] = useState(() => isWindowMaximized());
    const tunerRef = useRef<HTMLDivElement>(null);
    const saveTimerRef = useRef<number | null>(null);
    const pendingSettingsRef = useRef<AppSettings | null>(null);

    const rawUiScale = Number(settings?.uiScale ?? 1);
    const uiScale = Number.isFinite(rawUiScale) ? Math.min(1.5, Math.max(0.8, rawUiScale)) : 1;
    const rawGlassBlur = Number(settings?.glassBlur ?? 14);
    const glassBlur = Number.isFinite(rawGlassBlur) ? Math.min(30, Math.max(0, rawGlassBlur)) : 14;

    const settingsQuery = useQuery({ queryKey: ['settings'], queryFn: fetchSettings });
    const classesQuery = useQuery({ queryKey: ['classes'], queryFn: fetchClasses });
    const appInfoQuery = useQuery({ queryKey: ['appInfo'], queryFn: fetchAppInfo });
    const totalTimeQuery = useQuery({
        queryKey: ['logs-sum-all'],
        queryFn: () => fetchLogsAggregate({ sum: true })
    });

    useEffect(() => {
        if (settingsQuery.data) setSettings(settingsQuery.data);
    }, [settingsQuery.data, setSettings]);

    useEffect(() => {
        if (classesQuery.data) setClasses(classesQuery.data);
    }, [classesQuery.data, setClasses]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setSearchOpen((v) => !v);
            }
        };
        window.addEventListener('keydown', onKey);
        const unregister = registerGlobalShortcut('Ctrl+Shift+A', () => {
            navigate('/logEditor/' + new Date().toISOString().slice(0, 10));
        });
        return () => {
            window.removeEventListener('keydown', onKey);
            unregister();
        };
    }, [navigate]);

    const openQuickCapture = useCallback(() => {
        if (isNw && openQuickCapturePopup(useAppStore.getState().language)) return;
        focusWindow();
        setQuickOpen(true);
    }, []);
    const openStopTimer = useCallback(() => {
        if (!readActiveTimer()) {
            pushToast(t('quickCapture.noActive'), 'info');
            return;
        }
        if (isNw && openStopTimerPopup(useAppStore.getState().language)) return;
        focusWindow();
        setStopOpen(true);
    }, [t, pushToast]);

    useEffect(() => {
        if (isNw) {
            const unregisterQuick = registerGlobalShortcut('Ctrl+Alt+N', openQuickCapture);
            const unregisterStop = registerGlobalShortcut('Ctrl+Alt+E', openStopTimer);
            return () => {
                unregisterQuick();
                unregisterStop();
            };
        }
        const onKey = (e: KeyboardEvent) => {
            if (!e.ctrlKey || !e.altKey) return;
            const key = e.key.toLowerCase();
            if (key === 'n') {
                e.preventDefault();
                openQuickCapture();
            } else if (key === 'e') {
                e.preventDefault();
                openStopTimer();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [openQuickCapture, openStopTimer]);

    useEffect(
        () =>
            subscribeDataChanged(() => {
                queryClient.invalidateQueries();
            }),
        [queryClient]
    );

    useEffect(() => {
        document.title = 'Life Time Tracker';
        document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';
    }, [language]);

    useEffect(() => {
        const root = document.documentElement;
        const image = typeof backgroundImage === 'string' ? backgroundImage.trim() : '';
        if (image) {
            const safe = image.replace(/["\\\r\n]/g, (ch) => encodeURIComponent(ch));
            root.style.setProperty('--page-bg-image', `url("${safe}")`);
        } else {
            root.style.removeProperty('--page-bg-image');
        }
        root.classList.toggle('has-bg-image', !!image);
    }, [backgroundImage]);

    useEffect(() => {
        const root = document.documentElement;
        root.style.zoom = uiScale === 1 ? '' : String(uiScale);
    }, [uiScale]);

    useEffect(() => {
        document.documentElement.style.setProperty('--glass-blur', `${glassBlur}px`);
    }, [glassBlur]);

    useEffect(() => subscribeWindowStateChange(() => setMaximized(isWindowMaximized())), []);

    useEffect(() => {
        if (!openTuner) return;
        const onDown = (e: MouseEvent) => {
            if (tunerRef.current && !tunerRef.current.contains(e.target as Node)) setOpenTuner(null);
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setOpenTuner(null);
        };
        window.addEventListener('mousedown', onDown);
        window.addEventListener('keydown', onKey);
        return () => {
            window.removeEventListener('mousedown', onDown);
            window.removeEventListener('keydown', onKey);
        };
    }, [openTuner]);

    useEffect(
        () => () => {
            if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
        },
        []
    );

    const updateUiSetting = (patch: Partial<AppSettings>) => {
        const current = useAppStore.getState().settings ?? ({} as AppSettings);
        const next = { ...current, ...patch } as AppSettings;
        setSettings(next);
        queryClient.setQueryData(['settings'], next);
        pendingSettingsRef.current = next;
        if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = window.setTimeout(() => {
            const toSave = pendingSettingsRef.current;
            pendingSettingsRef.current = null;
            if (!toSave) return;
            saveSettings(toSave).catch(() => pushToast(t('common.error'), 'error'));
        }, 350);
    };

    const totalTime = totalTimeQuery.data?.[0]?.totalTime ?? 0;
    const info = appInfoQuery.data;
    const logoSrc = typeof logoImage === 'string' ? logoImage.trim() : '';

    useEffect(() => {
        setLogoFailed(false);
    }, [logoSrc]);

    return (
        <div className="shell">
            <aside className="sidebar">
                <div className="brand">
                    {logoSrc && !logoFailed ? (
                        <div className="brand-mark has-image">
                            <img src={logoSrc} alt="" onError={() => setLogoFailed(true)} />
                        </div>
                    ) : (
                        <div className="brand-mark">LTT</div>
                    )}
                    <div>
                        <div className="brand-title">{t('brand.title')}</div>
                        <div className="brand-subtitle">{t('brand.subtitle')}</div>
                    </div>
                </div>
                <nav className="nav">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}
                            >
                                <Icon size={16} strokeWidth={1.9} className="nav-icon" />
                                <span>{t(item.key)}</span>
                            </NavLink>
                        );
                    })}
                </nav>
            </aside>
            <div className="main">
                <header className="topbar">
                    <div className="topbar-left">
                        <button
                            type="button"
                            className="icon-btn"
                            title={t('header.back')}
                            onClick={() => navigate(-1)}
                        >
                            <ChevronLeft size={16} />
                        </button>
                        <button
                            type="button"
                            className="icon-btn"
                            title={t('header.forward')}
                            onClick={() => navigate(1)}
                        >
                            <ChevronRight size={16} />
                        </button>
                    </div>
                    <div className="topbar-actions">
                        <button
                            type="button"
                            className="icon-btn"
                            title={`${t('quickCapture.trigger')} (Ctrl+Alt+N / Ctrl+Alt+E)`}
                            onClick={openQuickCapture}
                        >
                            <PenLine size={15} />
                        </button>
                        <button
                            type="button"
                            className="icon-btn"
                            title={`${t('search.title')} (${t('search.hint')})`}
                            onClick={() => setSearchOpen(true)}
                        >
                            <Search size={15} />
                        </button>
                        <button
                            type="button"
                            className="icon-btn"
                            title={t('header.help')}
                            onClick={() => setHelpOpen(true)}
                        >
                            <HelpCircle size={15} />
                        </button>
                        <div className="topbar-tuner" ref={tunerRef}>
                            <div className="topbar-popover-anchor">
                                <button
                                    type="button"
                                    className={'icon-btn' + (openTuner === 'font' ? ' active' : '')}
                                    title={t('header.fontSize')}
                                    onClick={() => setOpenTuner((prev) => (prev === 'font' ? null : 'font'))}
                                >
                                    <ALargeSmall size={16} />
                                </button>
                                {openTuner === 'font' ? (
                                    <div className="topbar-popover" role="dialog" aria-label={t('header.fontSize')}>
                                        <div className="topbar-popover-head">
                                            <span>{t('header.fontSize')}</span>
                                            <span className="topbar-popover-value">{Math.round(uiScale * 100)}%</span>
                                        </div>
                                        <input
                                            type="range"
                                            className="tuner-slider"
                                            min={0.8}
                                            max={1.5}
                                            step={0.05}
                                            value={uiScale}
                                            onChange={(e) => updateUiSetting({ uiScale: Number(e.target.value) })}
                                        />
                                        <div className="topbar-popover-scale">
                                            <span>80%</span>
                                            <span>150%</span>
                                        </div>
                                    </div>
                                ) : null}
                            </div>
                            <div className="topbar-popover-anchor">
                                <button
                                    type="button"
                                    className={'icon-btn' + (openTuner === 'blur' ? ' active' : '')}
                                    title={t('header.glassBlur')}
                                    onClick={() => setOpenTuner((prev) => (prev === 'blur' ? null : 'blur'))}
                                >
                                    <Droplets size={15} />
                                </button>
                                {openTuner === 'blur' ? (
                                    <div className="topbar-popover" role="dialog" aria-label={t('header.glassBlur')}>
                                        <div className="topbar-popover-head">
                                            <span>{t('header.glassBlur')}</span>
                                            <span className="topbar-popover-value">{glassBlur}px</span>
                                        </div>
                                        <input
                                            type="range"
                                            className="tuner-slider"
                                            min={0}
                                            max={30}
                                            step={1}
                                            value={glassBlur}
                                            onChange={(e) => updateUiSetting({ glassBlur: Number(e.target.value) })}
                                        />
                                        <div className="topbar-popover-scale">
                                            <span>0px</span>
                                            <span>30px</span>
                                        </div>
                                    </div>
                                ) : null}
                            </div>
                        </div>
                        <LanguageSwitcher />
                        <Link to="/lab" className="icon-btn" title={t('header.lab')}>
                            <FlaskConical size={15} />
                        </Link>
                        <Link to="/logCheck" className="icon-btn" title={t('header.logCheck')}>
                            <FileCheck2 size={15} />
                        </Link>
                        <Link to="/settings" className="icon-btn" title={t('header.settings')}>
                            <SettingsIcon size={15} />
                        </Link>
                        <button
                            type="button"
                            className="icon-btn"
                            title={t('header.minimize')}
                            onClick={minimizeWindow}
                        >
                            <Minus size={15} />
                        </button>
                        <button
                            type="button"
                            className="icon-btn"
                            title={maximized ? t('header.restore') : t('header.maximize')}
                            onClick={toggleMaximizeWindow}
                        >
                            {maximized ? <Copy size={14} /> : <Square size={13} />}
                        </button>
                        <button type="button" className="icon-btn" title={t('header.close')} onClick={closeWindow}>
                            <X size={15} />
                        </button>
                    </div>
                </header>
                <main className="content">
                    <Suspense fallback={<LoadingState label={t('common.loading')} />}>
                        <Routes>
                            <Route path="/" element={<Navigate to="/dashboard" replace />} />
                            <Route path="/dashboard" element={<Dashboard />} />
                            <Route path="/reports/*" element={<Reports />} />
                            <Route path="/logs" element={<Logs />} />
                            <Route path="/settings" element={<Settings />} />
                            <Route path="/goals" element={<Goals />} />
                            <Route path="/tasks" element={<Tasks />} />
                            <Route path="/projects" element={<Projects />} />
                            <Route path="/logEditor" element={<LogEditor />} />
                            <Route path="/logEditor/:date" element={<LogEditor />} />
                            <Route path="/affects" element={<Affects />} />
                            <Route path="/calendar" element={<Calendar />} />
                            <Route path="/routine" element={<Routine />} />
                            <Route path="/lab" element={<Lab />} />
                            <Route path="/logCheck" element={<LogCheck />} />
                            <Route
                                path="*"
                                element={<Placeholder titleKey="notFound.title" route="not-found" notFound />}
                            />
                        </Routes>
                    </Suspense>
                </main>
                <footer className="statusbar">
                    <div className="statusbar-left">
                        <span className="status-item">
                            <FolderKanban size={13} /> {info?.projectCount ?? '-'} {t('footer.projects')}
                        </span>
                        <span className="status-item">
                            <ListTodo size={13} /> {info?.taskCount ?? '-'} {t('footer.tasks')}
                        </span>
                        <span className="status-item">
                            <ScrollText size={13} /> {info?.logCount ?? '-'} {t('footer.logs')}
                        </span>
                    </div>
                    <div className="statusbar-right">
                        <span className="status-item">{formatDuration(totalTime)}</span>
                    </div>
                </footer>
            </div>
            <ToastHost />
            <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
            <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
            {quickOpen ? <QuickCapture onClose={() => setQuickOpen(false)} /> : null}
            {stopOpen ? <StopTimer onClose={() => setStopOpen(false)} /> : null}
        </div>
    );
}
