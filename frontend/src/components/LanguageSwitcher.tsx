import { useAppStore } from '../stores/appStore';
import { useT } from '../i18n/useT';

export default function LanguageSwitcher() {
    const language = useAppStore((s) => s.language);
    const setLanguage = useAppStore((s) => s.setLanguage);
    const t = useT();
    return (
        <div className="lang-switch" title={t('header.language')} role="group" aria-label={t('header.language')}>
            <button
                type="button"
                className={'lang-option' + (language === 'zh' ? ' active' : '')}
                onClick={() => setLanguage('zh')}
            >
                {t('header.langZh')}
            </button>
            <button
                type="button"
                className={'lang-option' + (language === 'en' ? ' active' : '')}
                onClick={() => setLanguage('en')}
            >
                {t('header.langEn')}
            </button>
        </div>
    );
}
