import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchClasses } from '../api/client';
import { useAppStore } from '../stores/appStore';
import QuickCapture from '../components/QuickCapture';
import StopTimer from '../components/StopTimer';
import ToastHost from '../components/ui/ToastHost';
import { closeWindow } from '../platform/nw';

export type PopupKind = 'quick' | 'stop';

/**
 * Standalone small window opened by the global quick-capture / stop-timer shortcuts.
 * Renders only the capture dialog so the main application window stays untouched
 * (in the background or maximized).
 */
export default function Popup({ kind }: { kind: PopupKind }) {
    const setClasses = useAppStore((s) => s.setClasses);
    const setLanguage = useAppStore((s) => s.setLanguage);
    const classesQuery = useQuery({ queryKey: ['classes'], queryFn: fetchClasses });

    useEffect(() => {
        if (classesQuery.data) setClasses(classesQuery.data);
    }, [classesQuery.data, setClasses]);

    useEffect(() => {
        const lang = new URLSearchParams(window.location.search).get('lang');
        if (lang === 'zh' || lang === 'en') setLanguage(lang);
        document.documentElement.classList.add('popup-body');
        document.body.classList.add('popup-body');
        document.title = 'Life Time Tracker';
        return () => {
            document.documentElement.classList.remove('popup-body');
            document.body.classList.remove('popup-body');
        };
    }, [setLanguage]);

    return (
        <div className="popup-window">
            {kind === 'stop' ? <StopTimer onClose={closeWindow} popup /> : <QuickCapture onClose={closeWindow} popup />}
            <ToastHost />
        </div>
    );
}
