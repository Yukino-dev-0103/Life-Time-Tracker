import { useT } from '../i18n/useT';

export default function Placeholder({
    titleKey,
    route,
    notFound
}: {
    titleKey: string;
    route: string;
    notFound?: boolean;
}) {
    const t = useT();
    const title = t(titleKey);
    return (
        <div className="page">
            <div className="page-header">
                <div>
                    <h1>{title}</h1>
                    {!notFound ? <p className="muted">{t('placeholder.description')}</p> : null}
                </div>
                {!notFound ? <span className="badge badge-accent">{t('placeholder.badge')}</span> : null}
            </div>
            <div className="panel placeholder-panel">
                <div className="code-hint">{route}</div>
                {notFound ? <p>{t('notFound.title')}</p> : null}
            </div>
        </div>
    );
}
