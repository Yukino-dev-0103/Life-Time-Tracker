import dayjs, { type Dayjs } from 'dayjs';
import isoWeek from 'dayjs/plugin/isoWeek';
import 'dayjs/locale/zh-cn';

dayjs.extend(isoWeek);

export type DateType =
    'yesterday' | 'today' | 'weekly' | 'last_three_day' | 'last_seven_day' | 'monthly' | 'last_month';

export const DATE_FORMAT = 'YYYY-MM-DD';

export function formatDuration(minutes: number | null | undefined): string {
    if (minutes === null || minutes === undefined || Number.isNaN(minutes)) return '-';
    const total = Math.round(minutes);
    const sign = total < 0 ? '-' : '';
    const abs = Math.abs(total);
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    if (h > 0 && m > 0) return `${sign}${h}h ${m}min`;
    if (h > 0) return `${sign}${h}h`;
    return `${sign}${m}min`;
}

export function formatMinutesShort(minutes: number): string {
    const abs = Math.abs(minutes);
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    if (h > 0 && m > 0) return `${h}h${m}m`;
    if (h > 0) return `${h}h`;
    return `${m}m`;
}

export function startOfDay(d: Dayjs = dayjs()): Dayjs {
    return d.startOf('day');
}

export function endOfDay(d: Dayjs = dayjs()): Dayjs {
    return d.endOf('day');
}

export function rangeToDate(type: DateType): { start: string; end: string } {
    const now = dayjs();
    switch (type) {
        case 'yesterday':
            return {
                start: now.subtract(1, 'day').startOf('day').toISOString(),
                end: now.subtract(1, 'day').endOf('day').toISOString()
            };
        case 'today':
            return { start: now.startOf('day').toISOString(), end: now.endOf('day').toISOString() };
        case 'weekly':
            return { start: now.startOf('week').toISOString(), end: now.endOf('week').toISOString() };
        case 'last_three_day':
            return { start: now.subtract(3, 'day').startOf('day').toISOString(), end: now.endOf('day').toISOString() };
        case 'last_seven_day':
            return { start: now.subtract(7, 'day').startOf('day').toISOString(), end: now.endOf('day').toISOString() };
        case 'monthly':
            return { start: now.startOf('month').toISOString(), end: now.endOf('month').toISOString() };
        case 'last_month':
            return {
                start: now.subtract(1, 'month').startOf('month').toISOString(),
                end: now.subtract(1, 'month').endOf('month').toISOString()
            };
    }
}

export function granularityRange(granularity: string): { start: string; end: string; diff: number } {
    const now = dayjs();
    let start: Dayjs;
    let end: Dayjs;
    switch (granularity) {
        case 'week':
            start = now.startOf('week');
            end = now.endOf('week');
            break;
        case 'month':
            start = now.startOf('month');
            end = now.endOf('month');
            break;
        case 'year':
            start = now.startOf('year');
            end = now.endOf('year');
            break;
        case 'day':
        default:
            start = now.startOf('day');
            end = now.endOf('day');
            break;
    }
    const diff = Math.max(1, end.diff(start, 'day') + 1);
    return { start: start.toISOString(), end: end.toISOString(), diff };
}

export function formatNumber(value: number | null | undefined): string {
    if (value === null || value === undefined || Number.isNaN(value)) return '-';
    return Math.round(value).toLocaleString();
}

export function formatPercent(value: number | null | undefined, digits = 1): string {
    if (value === null || value === undefined || Number.isNaN(value)) return '-';
    return `${value.toFixed(digits)}%`;
}

export function relativeTime(iso?: string | null): string {
    if (!iso) return '-';
    const target = dayjs(iso);
    const now = dayjs();
    const diffMin = now.diff(target, 'minute');
    if (diffMin < 1) return 'just now';
    if (diffMin < 60) return `${diffMin}m`;
    const diffH = now.diff(target, 'hour');
    if (diffH < 24) return `${diffH}h`;
    const diffD = now.diff(target, 'day');
    if (diffD < 30) return `${diffD}d`;
    return target.format('YYYY-MM-DD');
}
