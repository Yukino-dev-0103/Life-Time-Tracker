import { create } from 'zustand';
import type { AppSettings, LogClass } from '../api/client';
import { getStoredLanguage, persistLanguage, type Language } from '../i18n';

interface AppState {
    language: Language;
    settings: AppSettings | null;
    classes: LogClass[];
    setLanguage: (language: Language) => void;
    setSettings: (settings: AppSettings | null) => void;
    setClasses: (classes: LogClass[]) => void;
    classById: (id: string) => LogClass | undefined;
}

const initialLanguage = getStoredLanguage();
persistLanguage(initialLanguage);

export const useAppStore = create<AppState>((set, get) => ({
    language: initialLanguage,
    settings: null,
    classes: [],
    setLanguage: (language) => {
        persistLanguage(language);
        set({ language });
    },
    setSettings: (settings) => set({ settings }),
    setClasses: (classes) => set({ classes }),
    classById: (id) => get().classes.find((c) => c._id === id)
}));
