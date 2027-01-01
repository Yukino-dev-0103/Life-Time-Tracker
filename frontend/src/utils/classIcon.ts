import {
    BedDouble,
    Bike,
    BookOpen,
    Briefcase,
    Car,
    CircleDot,
    Clock,
    Code,
    Coffee,
    Dumbbell,
    Film,
    FlaskConical,
    Footprints,
    Gamepad2,
    Gift,
    GraduationCap,
    Heart,
    HeartPulse,
    Home,
    Lightbulb,
    MessageCircle,
    Moon,
    Music,
    Palette,
    PenLine,
    Phone,
    Plane,
    ShoppingCart,
    Star,
    Sun,
    Tv,
    Utensils,
    type LucideIcon
} from 'lucide-react';

export interface ClassIconOption {
    key: string;
    zh: string;
    en: string;
    icon: LucideIcon;
}

/** Icons that can be assigned to a log class (custom icon picker + timeline). */
export const CLASS_ICON_OPTIONS: ClassIconOption[] = [
    { key: 'bike', zh: '自行车', en: 'Bike', icon: Bike },
    { key: 'briefcase', zh: '公文包', en: 'Briefcase', icon: Briefcase },
    { key: 'book', zh: '书本', en: 'Book', icon: BookOpen },
    { key: 'coffee', zh: '咖啡', en: 'Coffee', icon: Coffee },
    { key: 'film', zh: '场记板', en: 'Film', icon: Film },
    { key: 'bed', zh: '床', en: 'Bed', icon: BedDouble },
    { key: 'music', zh: '音乐', en: 'Music', icon: Music },
    { key: 'lightbulb', zh: '灵感', en: 'Idea', icon: Lightbulb },
    { key: 'code', zh: '代码', en: 'Code', icon: Code },
    { key: 'pencil', zh: '书写', en: 'Writing', icon: PenLine },
    { key: 'flask', zh: '实验', en: 'Lab', icon: FlaskConical },
    { key: 'graduation', zh: '学位帽', en: 'Graduation', icon: GraduationCap },
    { key: 'dumbbell', zh: '哑铃', en: 'Dumbbell', icon: Dumbbell },
    { key: 'footprints', zh: '足迹', en: 'Footprints', icon: Footprints },
    { key: 'heart', zh: '爱心', en: 'Heart', icon: Heart },
    { key: 'heart-pulse', zh: '心跳', en: 'Heartbeat', icon: HeartPulse },
    { key: 'game', zh: '游戏', en: 'Game', icon: Gamepad2 },
    { key: 'tv', zh: '电视', en: 'TV', icon: Tv },
    { key: 'utensils', zh: '餐具', en: 'Food', icon: Utensils },
    { key: 'car', zh: '汽车', en: 'Car', icon: Car },
    { key: 'plane', zh: '飞机', en: 'Plane', icon: Plane },
    { key: 'home', zh: '家', en: 'Home', icon: Home },
    { key: 'chat', zh: '聊天', en: 'Chat', icon: MessageCircle },
    { key: 'phone', zh: '电话', en: 'Phone', icon: Phone },
    { key: 'shopping', zh: '购物', en: 'Shopping', icon: ShoppingCart },
    { key: 'gift', zh: '礼物', en: 'Gift', icon: Gift },
    { key: 'palette', zh: '创作', en: 'Creative', icon: Palette },
    { key: 'star', zh: '星标', en: 'Star', icon: Star },
    { key: 'clock', zh: '时钟', en: 'Clock', icon: Clock },
    { key: 'sun', zh: '太阳', en: 'Sun', icon: Sun },
    { key: 'moon', zh: '月亮', en: 'Moon', icon: Moon }
];

const ICON_BY_KEY = new Map(CLASS_ICON_OPTIONS.map((option) => [option.key, option.icon]));
const OPTION_KEYS = CLASS_ICON_OPTIONS.map((option) => option.key);

/** Default icons for the built-in log classes when no custom icon is set. */
export const DEFAULT_CLASS_ICON_KEYS: Record<string, string> = {
    SPR: 'bike',
    WK: 'briefcase',
    STU: 'book',
    NT: 'coffee',
    ENT: 'film',
    BRK: 'bed',
    TK: 'lightbulb'
};

/** Legacy FontAwesome icon class names (old app stored e.g. `fa-bicycle`). */
const LEGACY_FA_ICON_MAP: Record<string, string> = {
    'fa-bicycle': 'bike',
    'fa-briefcase': 'briefcase',
    'fa-book': 'book',
    'fa-graduation-cap': 'graduation',
    'fa-coffee': 'coffee',
    'fa-cutlery': 'utensils',
    'fa-film': 'film',
    'fa-video-camera': 'film',
    'fa-television': 'tv',
    'fa-tv': 'tv',
    'fa-bed': 'bed',
    'fa-sun-o': 'sun',
    'fa-sun': 'sun',
    'fa-moon-o': 'moon',
    'fa-moon': 'moon',
    'fa-music': 'music',
    'fa-lightbulb-o': 'lightbulb',
    'fa-code': 'code',
    'fa-pencil': 'pencil',
    'fa-flask': 'flask',
    'fa-heart': 'heart',
    'fa-heartbeat': 'heart-pulse',
    'fa-gamepad': 'game',
    'fa-car': 'car',
    'fa-plane': 'plane',
    'fa-home': 'home',
    'fa-comments': 'chat',
    'fa-comment': 'chat',
    'fa-mobile': 'phone',
    'fa-phone': 'phone',
    'fa-shopping-cart': 'shopping',
    'fa-gift': 'gift',
    'fa-paint-brush': 'palette',
    'fa-star': 'star',
    'fa-clock-o': 'clock',
    'fa-road': 'footprints'
};

/**
 * Normalize a custom class icon value into a catalog key.
 * Accepts catalog keys (`music`), legacy FontAwesome names (`fa-music`)
 * and arbitrary lucide-style names (case-insensitive, `-`/`_` insensitive).
 */
export function normalizeIconKey(value?: string | null): string | null {
    if (!value || typeof value !== 'string') return null;
    const raw = value.trim().toLowerCase();
    if (!raw) return null;
    if (LEGACY_FA_ICON_MAP[raw]) return LEGACY_FA_ICON_MAP[raw];
    const cleaned = raw.replace(/^fa[srb]?[-_]/, '').replace(/[-_]/g, '');
    for (const key of OPTION_KEYS) {
        if (key.replace(/[-_]/g, '') === cleaned) return key;
    }
    // Common aliases from lucide/other icon sets.
    const aliases: Record<string, string> = {
        bookopen: 'book',
        beddouble: 'bed',
        penline: 'pencil',
        pencilline: 'pencil',
        flaskconical: 'flask',
        gamepad2: 'game',
        utensils: 'utensils',
        shoppingcart: 'shopping',
        messagecircle: 'chat'
    };
    return aliases[cleaned] ?? null;
}

export function classIconFor(key: string | null | undefined): LucideIcon {
    return (key && ICON_BY_KEY.get(key)) || CircleDot;
}

export interface ClassLike {
    _id: string;
    name?: string;
    color?: string;
    icon?: string;
}

/** Default icon key for a built-in class id (SPR/WK/...). */
export function defaultClassIconKey(cls?: Pick<ClassLike, '_id'> | null): string | null {
    if (!cls?._id) return null;
    return DEFAULT_CLASS_ICON_KEYS[cls._id.toUpperCase()] ?? null;
}

/**
 * Resolve the icon for a class document.
 * Order: user-customized `cls.icon` → built-in mapping by class id → none.
 */
export function resolveClassIcon(cls?: ClassLike | null): { key: string; Icon: LucideIcon } | null {
    if (!cls) return null;
    const customKey = normalizeIconKey(cls.icon);
    if (customKey) return { key: customKey, Icon: classIconFor(customKey) };
    const fallbackKey = defaultClassIconKey(cls);
    if (fallbackKey) return { key: fallbackKey, Icon: classIconFor(fallbackKey) };
    return null;
}

export interface ResolvedLogIcon {
    Icon: LucideIcon;
    color: string;
    classId?: string;
}

/**
 * Pick the timeline dot icon + color for a log entry.
 * Order: wake/sleep sign → class icon (custom icon or built-in mapping) →
 * class referenced by one of the log's tags (id/name match) → generic dot.
 */
export function resolveLogIcon(
    log: {
        classes?: Array<string | { _id?: string }> | null;
        tags?: string[] | null;
        signs?: string[] | null;
    },
    classMap: Map<string, ClassLike>
): ResolvedLogIcon {
    if (log.signs?.includes('wake')) return { Icon: Sun, color: '#6366f1', classId: undefined };
    if (log.signs?.includes('sleep')) return { Icon: Moon, color: '#6366f1', classId: undefined };

    const classIds = (log.classes ?? [])
        .map((cls) => (typeof cls === 'string' ? cls : cls?._id))
        .filter((id): id is string => !!id);

    const lookup = (id: string): ClassLike | undefined =>
        classMap.get(id) ?? classMap.get(id.toUpperCase()) ?? classMap.get(id.toLowerCase());

    for (const id of classIds) {
        const cls = lookup(id);
        if (!cls) continue;
        const resolved = resolveClassIcon(cls);
        if (resolved) {
            return { Icon: resolved.Icon, color: cls.color || '#6366f1', classId: cls._id };
        }
    }

    // A class with no icon mapping still contributes its color.
    for (const id of classIds) {
        const cls = lookup(id);
        if (cls) return { Icon: CircleDot, color: cls.color || '#6366f1', classId: cls._id };
    }

    // Fallback: tag equal to a class id or name (e.g. tag-only quick capture logs).
    for (const tag of log.tags ?? []) {
        const needle = tag.trim().toLowerCase();
        if (!needle) continue;
        for (const cls of classMap.values()) {
            const idMatch = cls._id.toLowerCase() === needle;
            const nameMatch = (cls.name ?? '').trim().toLowerCase() === needle;
            if (!idMatch && !nameMatch) continue;
            const resolved = resolveClassIcon(cls);
            if (resolved) {
                return { Icon: resolved.Icon, color: cls.color || '#6366f1', classId: cls._id };
            }
        }
    }

    return { Icon: CircleDot, color: '#6366f1', classId: undefined };
}
