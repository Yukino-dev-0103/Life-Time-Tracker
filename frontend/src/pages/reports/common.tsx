import type { ReactNode } from 'react';
import type { EChartsCoreOption } from 'echarts/core';
import { useT } from '../../i18n/useT';

export interface ReportBucket {
    _id: unknown;
    totalTime: number;
}

export const PALETTE = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#0ea5e9', '#8b5cf6', '#14b8a6', '#f97316'];

export function bucketLabel(id: unknown, map?: Map<string, { name: string }>): string {
    if (id && typeof id === 'object') {
        const obj = id as Record<string, unknown>;
        if (typeof obj.name === 'string' && obj.name) return obj.name;
        if (typeof obj._id === 'string') return map?.get(obj._id)?.name ?? obj._id;
    }
    const key = String(id ?? '');
    return map?.get(key)?.name ?? key;
}

export function RangeControls({
    start,
    end,
    onStart,
    onEnd
}: {
    start: string;
    end: string;
    onStart: (v: string) => void;
    onEnd: (v: string) => void;
}) {
    return (
        <div className="header-actions">
            <input className="input date-input" type="date" value={start} onChange={(e) => onStart(e.target.value)} />
            <span className="muted">~</span>
            <input className="input date-input" type="date" value={end} onChange={(e) => onEnd(e.target.value)} />
        </div>
    );
}

export function makePieOption(rows: { name: string; value: number; color?: string }[]): EChartsCoreOption {
    return {
        tooltip: { trigger: 'item', formatter: '{b}: {c} min ({d}%)' },
        legend: { type: 'scroll', bottom: 0, icon: 'circle', itemWidth: 8, itemHeight: 8, textStyle: { fontSize: 11 } },
        series: [
            {
                type: 'pie',
                radius: ['42%', '70%'],
                center: ['50%', '44%'],
                label: { fontSize: 11 },
                itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
                data: rows.map((r, i) => ({
                    name: r.name,
                    value: r.value,
                    itemStyle: { color: r.color || PALETTE[i % PALETTE.length] }
                }))
            }
        ]
    };
}

export function makeBarOption(
    rows: { name: string; value: number; color?: string }[],
    horizontal = false
): EChartsCoreOption {
    if (horizontal) {
        return {
            grid: { left: 90, right: 20, top: 10, bottom: 24 },
            tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
            xAxis: {
                type: 'value',
                axisLabel: { fontSize: 10, color: '#94a3b8' },
                splitLine: { lineStyle: { color: '#eef2f7' } }
            },
            yAxis: {
                type: 'category',
                inverse: true,
                data: rows.map((r) => r.name),
                axisLabel: { fontSize: 11, color: '#475569' }
            },
            series: [
                {
                    type: 'bar',
                    barMaxWidth: 16,
                    data: rows.map((r, i) => ({
                        value: r.value,
                        itemStyle: { color: r.color || PALETTE[i % PALETTE.length], borderRadius: [0, 4, 4, 0] }
                    }))
                }
            ]
        };
    }
    return {
        grid: { left: 38, right: 14, top: 14, bottom: 28 },
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
        xAxis: {
            type: 'category',
            data: rows.map((r) => r.name),
            axisLabel: { fontSize: 10, color: '#94a3b8', rotate: rows.length > 6 ? 30 : 0 }
        },
        yAxis: {
            type: 'value',
            axisLabel: { fontSize: 10, color: '#94a3b8' },
            splitLine: { lineStyle: { color: '#eef2f7' } }
        },
        series: [
            {
                type: 'bar',
                barMaxWidth: 26,
                data: rows.map((r, i) => ({
                    value: r.value,
                    itemStyle: { color: r.color || PALETTE[i % PALETTE.length], borderRadius: [4, 4, 0, 0] }
                }))
            }
        ]
    };
}

export function ReportPanel({
    title,
    children,
    loading,
    error,
    empty,
    onRetry
}: {
    title: string;
    children?: ReactNode;
    loading?: boolean;
    error?: unknown;
    empty?: boolean;
    onRetry?: () => void;
}) {
    const t = useT();
    return (
        <section className="panel">
            <div className="panel-header">
                <h2>{title}</h2>
            </div>
            {loading ? (
                <div className="state-view">
                    <span className="spinner" /> <span>{t('common.loading')}</span>
                </div>
            ) : error ? (
                <div className="state-view state-error">
                    <span>{t('common.error')}</span>
                    {onRetry ? (
                        <button type="button" className="btn btn-ghost btn-sm" onClick={onRetry}>
                            {t('common.retry')}
                        </button>
                    ) : null}
                </div>
            ) : empty ? (
                <div className="state-view state-empty">{t('reports.empty')}</div>
            ) : (
                children
            )}
        </section>
    );
}

export function makeCalendarHeatmapOption(rows: ReportBucket[], year: number): EChartsCoreOption {
    const data = rows.map((row) => [String(row._id), row.totalTime]);
    const max = Math.max(1, ...rows.map((r) => r.totalTime || 0));
    return {
        tooltip: {
            formatter: (p: { value?: [string, number] }) => (p.value ? `${p.value[0]}: ${p.value[1]} min` : '')
        },
        visualMap: {
            min: 0,
            max,
            orient: 'horizontal',
            left: 'center',
            bottom: 0,
            itemWidth: 10,
            itemHeight: 90,
            textStyle: { fontSize: 10 },
            inRange: { color: ['#eef2ff', '#c7d2fe', '#818cf8', '#4f46e5'] }
        },
        calendar: {
            top: 32,
            left: 40,
            right: 14,
            cellSize: ['auto', 15],
            range: String(year),
            splitLine: { show: false },
            itemStyle: { color: '#fff', borderWidth: 2, borderColor: '#f1f5f9' },
            dayLabel: { firstDay: 1, fontSize: 10, color: '#94a3b8', margin: 8 },
            monthLabel: { fontSize: 10, color: '#64748b', margin: 10 },
            yearLabel: { show: false }
        },
        series: [{ type: 'heatmap', coordinateSystem: 'calendar', data }]
    };
}
