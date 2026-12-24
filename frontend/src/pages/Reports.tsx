import { useLocation, NavLink } from 'react-router-dom';
import { useT } from '../i18n/useT';
import ReportsOverview from './reports/ReportsOverview';
import ReportsToday from './reports/ReportsToday';
import ReportsWeekly from './reports/ReportsWeekly';
import ReportsTags from './reports/ReportsTags';
import ReportsProject from './reports/ReportsProject';
import ReportsRelation from './reports/ReportsRelation';
import ReportsClasses from './reports/ReportsClasses';
import ReportsAnnual from './reports/ReportsAnnual';

const reportNav = [
    { key: 'overview', labelKey: 'reports.nav.overview' },
    { key: 'today', labelKey: 'reports.nav.today' },
    { key: 'weekly', labelKey: 'reports.nav.weekly' },
    { key: 'tags', labelKey: 'reports.nav.tags' },
    { key: 'project', labelKey: 'reports.nav.project' },
    { key: 'relationship', labelKey: 'reports.nav.relation' },
    { key: 'classes', labelKey: 'reports.nav.classes' },
    { key: 'annual', labelKey: 'reports.nav.annual' }
];

export default function Reports() {
    const t = useT();
    const location = useLocation();
    const active = location.pathname.split('/')[2] || 'overview';

    return (
        <div className="page reports-page">
            <div className="page-header">
                <div>
                    <h1>{t('reports.title')}</h1>
                </div>
            </div>
            <div className="reports-layout">
                <aside className="panel reports-sidebar">
                    <nav className="reports-nav">
                        {reportNav.map((item) => (
                            <NavLink
                                key={item.key}
                                to={`/reports/${item.key}`}
                                className={'reports-nav-item' + (active === item.key ? ' active' : '')}
                            >
                                {t(item.labelKey)}
                            </NavLink>
                        ))}
                    </nav>
                </aside>
                <div className="reports-main">
                    {active === 'today' ? (
                        <ReportsToday />
                    ) : active === 'weekly' ? (
                        <ReportsWeekly />
                    ) : active === 'tags' ? (
                        <ReportsTags />
                    ) : active === 'project' ? (
                        <ReportsProject />
                    ) : active === 'relationship' ? (
                        <ReportsRelation />
                    ) : active === 'classes' ? (
                        <ReportsClasses />
                    ) : active === 'annual' ? (
                        <ReportsAnnual />
                    ) : (
                        <ReportsOverview />
                    )}
                </div>
            </div>
        </div>
    );
}
