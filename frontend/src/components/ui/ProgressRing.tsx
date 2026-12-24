interface ProgressRingProps {
    percent: number;
    size?: number;
    stroke?: number;
    label?: string;
    color?: string;
}

export default function ProgressRing({ percent, size = 44, stroke = 5, label, color = '#f59e0b' }: ProgressRingProps) {
    const clamped = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
    const radius = (size - stroke) / 2;
    const circumference = 2 * Math.PI * radius;
    const dash = (clamped / 100) * circumference;
    return (
        <div className="progress-ring" style={{ width: size, height: size }}>
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke="var(--border)"
                    strokeWidth={stroke}
                />
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke={color}
                    strokeWidth={stroke}
                    strokeDasharray={`${dash} ${circumference - dash}`}
                    strokeLinecap="round"
                    transform={`rotate(-90 ${size / 2} ${size / 2})`}
                />
            </svg>
            <span className="progress-ring-label">{label ?? `${clamped.toFixed(1)}%`}</span>
        </div>
    );
}
