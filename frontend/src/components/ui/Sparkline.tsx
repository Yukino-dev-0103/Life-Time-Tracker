interface SparklineProps {
    values: number[];
    color?: string;
    width?: number;
    height?: number;
}

export default function Sparkline({ values, color = '#6366f1', width = 84, height = 26 }: SparklineProps) {
    if (!values.length) {
        return <svg width={width} height={height} className="sparkline" aria-hidden="true" />;
    }
    const max = Math.max(...values, 1);
    const min = Math.min(...values, 0);
    const span = Math.max(1, max - min);
    const stepX = values.length > 1 ? width / (values.length - 1) : 0;
    const points = values.map((v, i) => {
        const x = i * stepX;
        const y = height - 2 - ((v - min) / span) * (height - 4);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    return (
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="sparkline" aria-hidden="true">
            <polyline
                fill="none"
                stroke={color}
                strokeWidth="1.6"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={points.join(' ')}
            />
        </svg>
    );
}
