import dayjs, { type Dayjs } from 'dayjs';

export interface HolidayDefinition {
    id: string;
    nameZh: string;
    nameEn: string;
    greetingZh: string;
    greetingEn: string;
}

export interface HolidayOccurrence extends HolidayDefinition {
    /** Gregorian date in YYYY-MM-DD. */
    date: string;
}

interface SolarHoliday extends HolidayDefinition {
    month: number;
    day: number;
}

const SOLAR_HOLIDAYS: SolarHoliday[] = [
    {
        id: 'new-year',
        month: 1,
        day: 1,
        nameZh: '元旦',
        nameEn: "New Year's Day",
        greetingZh: '元旦快乐~',
        greetingEn: 'Happy New Year!'
    },
    {
        id: 'valentine',
        month: 2,
        day: 14,
        nameZh: '情人节',
        nameEn: "Valentine's Day",
        greetingZh: '情人节快乐~',
        greetingEn: 'Happy Valentine’s Day!'
    },
    {
        id: 'women',
        month: 3,
        day: 8,
        nameZh: '妇女节',
        nameEn: "Women's Day",
        greetingZh: '妇女节快乐~',
        greetingEn: 'Happy Women’s Day!'
    },
    {
        id: 'arbor',
        month: 3,
        day: 12,
        nameZh: '植树节',
        nameEn: 'Arbor Day',
        greetingZh: '植树节',
        greetingEn: 'Arbor Day'
    },
    {
        id: 'april-fool',
        month: 4,
        day: 1,
        nameZh: '愚人节',
        nameEn: "April Fools' Day",
        greetingZh: '愚人节快乐~',
        greetingEn: 'April Fools’ Day!'
    },
    {
        id: 'labor',
        month: 5,
        day: 1,
        nameZh: '劳动节',
        nameEn: 'Labor Day',
        greetingZh: '劳动节快乐~',
        greetingEn: 'Happy Labor Day!'
    },
    {
        id: 'youth',
        month: 5,
        day: 4,
        nameZh: '青年节',
        nameEn: 'Youth Day',
        greetingZh: '青年节快乐~',
        greetingEn: 'Happy Youth Day!'
    },
    {
        id: 'children',
        month: 6,
        day: 1,
        nameZh: '儿童节',
        nameEn: "Children's Day",
        greetingZh: '儿童节快乐~',
        greetingEn: 'Happy Children’s Day!'
    },
    {
        id: 'party',
        month: 7,
        day: 1,
        nameZh: '建党节',
        nameEn: 'Party Founding Day',
        greetingZh: '建党节快乐~',
        greetingEn: 'Happy Party Founding Day!'
    },
    {
        id: 'army',
        month: 8,
        day: 1,
        nameZh: '建军节',
        nameEn: 'Army Day',
        greetingZh: '建军节快乐~',
        greetingEn: 'Happy Army Day!'
    },
    {
        id: 'teachers',
        month: 9,
        day: 10,
        nameZh: '教师节',
        nameEn: "Teachers' Day",
        greetingZh: '教师节快乐~',
        greetingEn: 'Happy Teachers’ Day!'
    },
    {
        id: 'national',
        month: 10,
        day: 1,
        nameZh: '国庆节',
        nameEn: 'National Day',
        greetingZh: '国庆节快乐~',
        greetingEn: 'Happy National Day!'
    },
    {
        id: 'christmas-eve',
        month: 12,
        day: 24,
        nameZh: '平安夜',
        nameEn: 'Christmas Eve',
        greetingZh: '平安夜快乐~',
        greetingEn: 'Merry Christmas Eve!'
    },
    {
        id: 'christmas',
        month: 12,
        day: 25,
        nameZh: '圣诞节',
        nameEn: 'Christmas Day',
        greetingZh: '圣诞快乐~',
        greetingEn: 'Merry Christmas!'
    }
];

const LUNAR_FESTIVALS: Record<string, HolidayDefinition> = {
    '1-1': {
        id: 'spring-festival',
        nameZh: '春节',
        nameEn: 'Spring Festival',
        greetingZh: '春节快乐~',
        greetingEn: 'Happy Spring Festival!'
    },
    '1-15': {
        id: 'lantern',
        nameZh: '元宵节',
        nameEn: 'Lantern Festival',
        greetingZh: '元宵节快乐~',
        greetingEn: 'Happy Lantern Festival!'
    },
    '5-5': {
        id: 'dragon-boat',
        nameZh: '端午节',
        nameEn: 'Dragon Boat Festival',
        greetingZh: '端午安康',
        greetingEn: 'Happy Dragon Boat Festival!'
    },
    '7-7': {
        id: 'qixi',
        nameZh: '七夕节',
        nameEn: 'Qixi Festival',
        greetingZh: '七夕快乐~',
        greetingEn: 'Happy Qixi Festival!'
    },
    '8-15': {
        id: 'mid-autumn',
        nameZh: '中秋节',
        nameEn: 'Mid-Autumn Festival',
        greetingZh: '中秋快乐~',
        greetingEn: 'Happy Mid-Autumn Festival!'
    },
    '9-9': {
        id: 'double-ninth',
        nameZh: '重阳节',
        nameEn: 'Double Ninth Festival',
        greetingZh: '重阳节安康',
        greetingEn: 'Double Ninth Festival'
    },
    '12-8': {
        id: 'laba',
        nameZh: '腊八节',
        nameEn: 'Laba Festival',
        greetingZh: '腊八节快乐~',
        greetingEn: 'Happy Laba Festival!'
    }
};

const QINGMING: HolidayDefinition = {
    id: 'qingming',
    nameZh: '清明节',
    nameEn: 'Qingming Festival',
    greetingZh: '清明安康',
    greetingEn: 'Qingming Festival'
};

const LUNAR_MONTH_MAP: Record<string, number> = {
    正月: 1,
    二月: 2,
    三月: 3,
    四月: 4,
    五月: 5,
    六月: 6,
    七月: 7,
    八月: 8,
    九月: 9,
    十月: 10,
    冬月: 11,
    十一月: 11,
    腊月: 12,
    十二月: 12
};

const lunarFormatter = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Shanghai'
});

function getLunarDate(year: number, month: number, day: number): { month: number; day: number } | null {
    try {
        // Noon in Beijing time, independent of the machine timezone.
        const date = new Date(Date.UTC(year, month - 1, day, 4));
        const parts = lunarFormatter.formatToParts(date);
        let monthValue = '';
        let dayValue = '';
        for (const part of parts) {
            if (part.type === 'month') monthValue = part.value;
            if (part.type === 'day') dayValue = part.value;
        }
        if (!monthValue || monthValue.startsWith('闰')) return null;
        const lunarMonth = LUNAR_MONTH_MAP[monthValue];
        const lunarDay = Number.parseInt(dayValue, 10);
        if (!lunarMonth || !Number.isFinite(lunarDay)) return null;
        return { month: lunarMonth, day: lunarDay };
    } catch {
        return null;
    }
}

function toDateString(year: number, month: number, day: number): string {
    const m = String(month).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    return `${year}-${m}-${d}`;
}

/** Qingming festival date (April 4–6) using the 21st-century solar-term formula. */
function getQingmingDay(year: number): number {
    const y = year % 100;
    return Math.floor(y * 0.2422 + 4.81) - Math.floor(y / 4);
}

/** Day of month for the Nth weekday of a month (weekday: 0=Sunday … 6=Saturday). */
function nthWeekdayOfMonth(year: number, month: number, weekday: number, n: number): number {
    const first = new Date(year, month - 1, 1).getDay();
    const offset = (weekday - first + 7) % 7;
    return 1 + offset + (n - 1) * 7;
}

const yearCache = new Map<number, HolidayOccurrence[]>();

function buildYearHolidays(year: number): HolidayOccurrence[] {
    const result: HolidayOccurrence[] = [];
    const seen = new Set<string>();
    const add = (def: HolidayDefinition, dateStr: string) => {
        const key = `${def.id}-${dateStr}`;
        if (seen.has(key)) return;
        seen.add(key);
        result.push({ ...def, date: dateStr });
    };

    for (const holiday of SOLAR_HOLIDAYS) {
        add(holiday, toDateString(year, holiday.month, holiday.day));
    }

    // Floating solar holidays: Mother's Day (2nd Sunday of May), Father's Day (3rd Sunday of June).
    add(
        {
            id: 'mother',
            nameZh: '母亲节',
            nameEn: "Mother's Day",
            greetingZh: '母亲节快乐~',
            greetingEn: 'Happy Mother’s Day!'
        },
        toDateString(year, 5, nthWeekdayOfMonth(year, 5, 0, 2))
    );
    add(
        {
            id: 'father',
            nameZh: '父亲节',
            nameEn: "Father's Day",
            greetingZh: '父亲节快乐~',
            greetingEn: 'Happy Father’s Day!'
        },
        toDateString(year, 6, nthWeekdayOfMonth(year, 6, 0, 3))
    );

    const qingmingDay = getQingmingDay(year);
    if (qingmingDay >= 1 && qingmingDay <= 30) {
        add(QINGMING, toDateString(year, 4, qingmingDay));
    }

    const cursor = new Date(year, 0, 1);
    while (cursor.getFullYear() === year) {
        const y = cursor.getFullYear();
        const m = cursor.getMonth() + 1;
        const d = cursor.getDate();
        const lunar = getLunarDate(y, m, d);
        if (lunar) {
            const festival = LUNAR_FESTIVALS[`${lunar.month}-${lunar.day}`];
            if (festival) add(festival, toDateString(y, m, d));
            if (lunar.month === 12 && lunar.day >= 29) {
                const next = new Date(y, m - 1, d + 1);
                const nextLunar = getLunarDate(next.getFullYear(), next.getMonth() + 1, next.getDate());
                if (nextLunar && nextLunar.month === 1 && nextLunar.day === 1) {
                    add(
                        {
                            id: 'new-year-eve',
                            nameZh: '除夕',
                            nameEn: "New Year's Eve",
                            greetingZh: '除夕快乐~',
                            greetingEn: 'Happy New Year’s Eve!'
                        },
                        toDateString(y, m, d)
                    );
                }
            }
        }
        cursor.setDate(cursor.getDate() + 1);
    }

    result.sort((a, b) => a.date.localeCompare(b.date));
    return result;
}

export function getYearHolidays(year: number): HolidayOccurrence[] {
    let cached = yearCache.get(year);
    if (!cached) {
        cached = buildYearHolidays(year);
        yearCache.set(year, cached);
    }
    return cached;
}

/** Holiday falling on the given day (or null). */
export function getHolidayOn(date: Dayjs): HolidayOccurrence | null {
    const dateStr = date.format('YYYY-MM-DD');
    const candidates = [...getYearHolidays(date.year()), ...getYearHolidays(date.year() + 1)];
    return candidates.find((holiday) => holiday.date === dateStr) ?? null;
}

export interface UpcomingHoliday extends HolidayOccurrence {
    daysUntil: number;
}

/** Upcoming holidays strictly after the given day, sorted by days remaining. */
export function getUpcomingHolidays(date: Dayjs, limit = 2): UpcomingHoliday[] {
    const today = date.startOf('day');
    const candidates = [...getYearHolidays(today.year()), ...getYearHolidays(today.year() + 1)];
    const upcoming: UpcomingHoliday[] = [];
    for (const holiday of candidates) {
        const daysUntil = dayjs(holiday.date).startOf('day').diff(today, 'day');
        if (daysUntil > 0) upcoming.push({ ...holiday, daysUntil });
    }
    upcoming.sort((a, b) => a.daysUntil - b.daysUntil);
    return upcoming.slice(0, limit);
}
