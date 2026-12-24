import { useCallback } from 'react';
import { useAppStore } from '../stores/appStore';
import { translate } from './index';

export function useT() {
    const language = useAppStore((s) => s.language);
    return useCallback(
        (key: string, params?: Record<string, string | number>) => translate(language, key, params),
        [language]
    );
}
