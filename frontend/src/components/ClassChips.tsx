import { CircleDot } from 'lucide-react';
import { useAppStore } from '../stores/appStore';
import { resolveClassIcon } from '../utils/classIcon';

interface ClassChipsProps {
    /** Currently selected class ids. */
    selected: string[];
    /** Called when a class chip is clicked. */
    onToggle: (classId: string) => void;
    disabled?: boolean;
    className?: string;
}

/**
 * Row of log-class buttons rendered with each class's custom icon and color.
 * Used by the quick-capture / stop-timer dialogs and the timeline class picker.
 */
export default function ClassChips({ selected, onToggle, disabled, className }: ClassChipsProps) {
    const classes = useAppStore((s) => s.classes);
    return (
        <div className={'class-chips' + (className ? ` ${className}` : '')}>
            {classes.map((cls) => {
                const resolved = resolveClassIcon(cls);
                const Icon = resolved?.Icon ?? CircleDot;
                const color = cls.color || '#6366f1';
                const active = selected.includes(cls._id);
                return (
                    <button
                        key={cls._id}
                        type="button"
                        className={'class-chip' + (active ? ' active' : '')}
                        style={active ? { borderColor: color, background: `${color}1f`, color } : undefined}
                        title={`${cls.name || cls._id} (${cls._id})`}
                        disabled={disabled}
                        onClick={() => onToggle(cls._id)}
                    >
                        <span className="class-icon-dot" style={{ background: color }}>
                            <Icon size={12} color="#fff" strokeWidth={2.2} />
                        </span>
                        <span className="class-chip-name">{cls.name || cls._id}</span>
                    </button>
                );
            })}
        </div>
    );
}
