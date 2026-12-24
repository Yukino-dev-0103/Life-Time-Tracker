import { useState } from 'react';
import { X } from 'lucide-react';
import { useT } from '../i18n/useT';
import logExample from '../content/help/editor.logExample.md?raw';
import shortcuts from '../content/help/editor.shortcuts.md?raw';
import goalFilter from '../content/help/goal.filter.md?raw';

const tabs = [
    { key: 'logExample', labelKey: 'help.logExample', content: logExample },
    { key: 'shortcuts', labelKey: 'help.shortcuts', content: shortcuts },
    { key: 'goalFilter', labelKey: 'help.goalFilter', content: goalFilter }
];

export default function HelpModal({ open, onClose }: { open: boolean; onClose: () => void }) {
    const t = useT();
    const [tab, setTab] = useState('logExample');
    if (!open) return null;
    const current = tabs.find((item) => item.key === tab) ?? tabs[0];
    return (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div className="modal" style={{ width: 760 }} role="dialog" aria-modal="true" aria-label={t('help.title')}>
                <div className="modal-header">
                    <h3>{t('help.title')}</h3>
                    <button type="button" className="icon-btn" onClick={onClose}>
                        <X size={15} />
                    </button>
                </div>
                <div className="modal-body help-body">
                    <div className="tabs">
                        {tabs.map((item) => (
                            <button
                                key={item.key}
                                type="button"
                                className={'tab-btn' + (tab === item.key ? ' active' : '')}
                                onClick={() => setTab(item.key)}
                            >
                                {t(item.labelKey)}
                            </button>
                        ))}
                    </div>
                    <pre className="help-pre">{current.content}</pre>
                </div>
            </div>
        </div>
    );
}
