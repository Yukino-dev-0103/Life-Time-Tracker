import { useEffect, useRef } from 'react';
import * as echarts from 'echarts/core';
import { BarChart, HeatmapChart, LineChart, PieChart, SunburstChart } from 'echarts/charts';
import {
    CalendarComponent,
    GridComponent,
    LegendComponent,
    TitleComponent,
    TooltipComponent,
    VisualMapComponent
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import type { EChartsCoreOption } from 'echarts/core';

echarts.use([
    PieChart,
    BarChart,
    LineChart,
    HeatmapChart,
    SunburstChart,
    GridComponent,
    TooltipComponent,
    LegendComponent,
    CalendarComponent,
    VisualMapComponent,
    TitleComponent,
    CanvasRenderer
]);

interface EChartProps {
    option: EChartsCoreOption;
    height?: number | string;
    className?: string;
    onClick?: (params: unknown) => void;
    empty?: boolean;
    emptyText?: string;
}

export default function EChart({ option, height = 220, className = '', onClick, empty, emptyText }: EChartProps) {
    const ref = useRef<HTMLDivElement | null>(null);
    const chartRef = useRef<echarts.ECharts | null>(null);

    useEffect(() => {
        if (!ref.current) return;
        const chart = echarts.init(ref.current, undefined, { renderer: 'canvas' });
        chartRef.current = chart;
        const observer = new ResizeObserver(() => chart.resize());
        observer.observe(ref.current);
        return () => {
            observer.disconnect();
            chart.dispose();
            chartRef.current = null;
        };
    }, []);

    useEffect(() => {
        if (!chartRef.current || empty) return;
        chartRef.current.setOption(option, { notMerge: true });
    }, [option, empty]);

    useEffect(() => {
        const chart = chartRef.current;
        if (!chart || !onClick) return;
        const handler = (params: unknown) => onClick(params);
        chart.on('click', handler);
        return () => {
            chart.off('click', handler);
        };
    }, [onClick]);

    if (empty) {
        return (
            <div className={`chart-empty ${className}`} style={{ height }}>
                {emptyText ?? ''}
            </div>
        );
    }
    return <div ref={ref} className={className} style={{ height, width: '100%' }} />;
}
