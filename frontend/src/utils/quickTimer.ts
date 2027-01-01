import dayjs from 'dayjs';
import { fetchLogContent, importLogContent } from '../api/client';

export interface ActiveTimer {
    /** Date (YYYY-MM-DD) of the log file the start line was written to. */
    date: string;
    /** Start time as written to the log, e.g. "0:55". */
    startTime: string;
    /** ISO timestamp of when the timer started (used to compute elapsed time). */
    startedAt: string;
    /** Exact log line written at start, used to turn it into a range at stop. */
    line: string;
    /** User's captured text (for display in the stop dialog). */
    text: string;
}

const ACTIVE_KEY = 'ltt-quick-active-timer';

export function readActiveTimer(): ActiveTimer | null {
    try {
        const raw = window.localStorage.getItem(ACTIVE_KEY);
        if (!raw) return null;
        const value = JSON.parse(raw) as Partial<ActiveTimer>;
        if (!value || typeof value.date !== 'string' || typeof value.line !== 'string') return null;
        return {
            date: value.date,
            startTime: String(value.startTime ?? ''),
            startedAt: String(value.startedAt ?? ''),
            line: value.line,
            text: String(value.text ?? '')
        };
    } catch {
        return null;
    }
}

export function writeActiveTimer(timer: ActiveTimer): void {
    try {
        window.localStorage.setItem(ACTIVE_KEY, JSON.stringify(timer));
    } catch {
        /* ignore storage errors */
    }
}

export function clearActiveTimer(): void {
    try {
        window.localStorage.removeItem(ACTIVE_KEY);
    } catch {
        /* ignore storage errors */
    }
}

/** Extract inline `#tag` hashtags from quick-capture text and remove them from the content. */
export function extractQuickTags(text: string): { text: string; tags: string[] } {
    const tags: string[] = [];
    const cleaned = text
        .replace(/(?:^|[\s\u4e00-\u9fff])#([^\s#]+)/g, (_match, tag: string) => {
            if (!tags.includes(tag)) tags.push(tag);
            return ' ';
        })
        .replace(/\s+/g, ' ')
        .trim();
    return { text: cleaned, tags };
}

/** Extract inline `{CLASS}` tokens (e.g. `{SPR}` or `{SPR,NT}`) and remove them from the content. */
export function extractQuickClasses(text: string): { text: string; classes: string[] } {
    const classes: string[] = [];
    const cleaned = text
        .replace(/\{([^{}]*)\}/g, (_match, inner: string) => {
            inner
                .split(',')
                .map((cls) => cls.trim())
                .filter(Boolean)
                .forEach((cls) => {
                    if (!classes.includes(cls)) classes.push(cls);
                });
            return ' ';
        })
        .replace(/\s+/g, ' ')
        .trim();
    return { text: cleaned, classes };
}

const AUTO_TAG_MAX_LENGTH = 24;

/** Make a safe `[tag]` value from free text (strip log-syntax characters, collapse spaces). */
function sanitizeAutoTag(text: string): string {
    return text
        .replace(/[[\]{},<>$`#()]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, AUTO_TAG_MAX_LENGTH)
        .trim();
}

/**
 * Build the log body (everything after the time prefix) from the user's text.
 * Inline `{CLASS}` tokens become the class prefix `{CLASS}`; inline `#tag` tokens
 * become the log's `[tag]` block; explicit `[tag]` syntax is kept. When no tag is
 * given, the typed text itself becomes the custom tag (old-style `[听音乐] 听音乐`)
 * instead of a fixed default tag; `defaultTag` is only a last-resort fallback for
 * text with no usable tag characters.
 */
export function buildLogBody(text: string, defaultTag: string): { body: string; text: string } {
    const classParsed = extractQuickClasses(text);
    const parsed = extractQuickTags(classParsed.text);
    const classPrefix = classParsed.classes.length ? `{${classParsed.classes.join(',')}}` : '';
    let tagPart: string;
    if (parsed.tags.length) {
        tagPart = `[${parsed.tags.join(',')}] ${parsed.text}`;
    } else if (/\[[^\]]+\]/.test(parsed.text)) {
        tagPart = parsed.text;
    } else {
        const autoTag = sanitizeAutoTag(parsed.text) || defaultTag;
        tagPart = `[${autoTag}] ${parsed.text}`;
    }
    return { body: `${classPrefix}${tagPart}`, text: parsed.text };
}

/** Build the start log line from the user's text. */
export function buildLogLine(timeStr: string, text: string, defaultTag: string): { line: string; text: string } {
    const entry = buildLogBody(text, defaultTag);
    return { line: `${timeStr} ${entry.body}`, text: entry.text };
}

/** Convert a timer's log line into editable form, e.g. `{SPR} #交通 测试事项`. */
export function buildEditableText(timer: ActiveTimer): string {
    const rest = timer.line.startsWith(`${timer.startTime} `)
        ? timer.line.slice(timer.startTime.length + 1)
        : timer.line;
    let remaining = rest;
    let classPrefix = '';
    const classMatch = remaining.match(/^\s*(\{[^{}]*\})\s*/);
    if (classMatch) {
        classPrefix = classMatch[1];
        remaining = remaining.slice(classMatch[0].length);
    }
    const match = remaining.match(/^\s*\[([^\]]+)\]\s*([\s\S]*)$/);
    if (match) {
        const tags = match[1]
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean);
        const hashtags = tags.map((tag) => `#${tag}`).join(' ');
        const textPart = [classPrefix, hashtags, match[2] ? match[2].trim() : ''].filter(Boolean).join(' ');
        return textPart.trim();
    }
    return timer.text || rest;
}

/** Append a line to the given day's log file and import it into the database. */
export async function appendLogLine(date: string, line: string): Promise<void> {
    const existing = await fetchLogContent(date);
    const previous = existing.fileContent ?? '';
    const base = previous && !previous.endsWith('\n') ? `${previous}\n` : previous;
    await importLogContent(date, `${base}${line}\n`);
}

/**
 * Convert the active timer's start line into a start~end range at `endAt`,
 * persist it to the log file + database, and clear the active timer.
 * `bodyOverride` (e.g. the edited content from the stop dialog) replaces the
 * original body after the time prefix when provided.
 */
export async function finishActiveTimer(timer: ActiveTimer, endAt: dayjs.Dayjs, bodyOverride?: string): Promise<void> {
    const endTime = endAt.format('H:mm');
    const rest =
        bodyOverride ??
        (timer.line.startsWith(`${timer.startTime} `) ? timer.line.slice(timer.startTime.length + 1) : timer.line);
    const rangeLine = `${timer.startTime}~${endTime} ${rest}`;
    const existing = await fetchLogContent(timer.date);
    const previous = existing.fileContent ?? '';
    const index = previous.lastIndexOf(timer.line);
    let nextContent: string;
    if (index >= 0) {
        nextContent = previous.slice(0, index) + rangeLine + previous.slice(index + timer.line.length);
    } else {
        // The start line was edited/removed manually: append the completed range instead.
        const base = previous && !previous.endsWith('\n') ? `${previous}\n` : previous;
        nextContent = `${base}${rangeLine}\n`;
    }
    await importLogContent(timer.date, nextContent);
    clearActiveTimer();
}

/** Toggle a single class in quick-capture editor text (clicking an active class clears it). */
export function toggleClassInText(text: string, classId: string): string {
    const classParsed = extractQuickClasses(text);
    if (classParsed.classes.includes(classId)) return classParsed.text;
    return `{${classId}} ${classParsed.text}`.trim();
}
