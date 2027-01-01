import { isNw } from '../platform/nw';

export const API_BASE =
    import.meta.env.VITE_API_BASE ??
    (import.meta.env.DEV ? '/api' : isNw || window.location.protocol === 'file:' ? 'http://localhost:24763' : '');

export class ApiError extends Error {
    constructor(
        public readonly path: string,
        public readonly status: number,
        message: string
    ) {
        super(message);
        this.name = 'ApiError';
    }
}

type QueryValue = string | number | boolean | undefined | null | Array<string | number>;
type QueryParams = Record<string, QueryValue>;

export function buildQuery(params?: QueryParams): string {
    if (!params) return '';
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
        if (value === undefined || value === null) continue;
        if (Array.isArray(value)) {
            if (value.length) query.set(key, value.join(','));
        } else {
            query.set(key, String(value));
        }
    }
    const qs = query.toString();
    return qs ? `?${qs}` : '';
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, init);
    if (!res.ok) {
        let detail = '';
        try {
            detail = await res.text();
        } catch {
            /* ignore */
        }
        throw new ApiError(path, res.status, detail || `HTTP ${res.status}`);
    }
    return (await res.json()) as T;
}

export function apiGet<T>(path: string, params?: QueryParams): Promise<T> {
    return request<T>(`${path}${buildQuery(params)}`);
}

export function apiPost<T>(path: string, body?: unknown): Promise<T> {
    return request<T>(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body)
    });
}

export function apiDelete<T>(path: string, params?: QueryParams): Promise<T> {
    return request<T>(`${path}${buildQuery(params)}`, { method: 'DELETE' });
}

/* ------------------------------- types ---------------------------------- */

export interface AppInfo {
    projectCount: number;
    taskCount: number;
    logCount: number;
}

export interface AppSettings {
    energy: number;
    sleepValue: number;
    normalCost: number;
    serverPort: number;
    logDir?: string;
    birthday?: string;
    startDate?: string;
    editorFontSize?: number;
    editorLineHeight?: number;
    editorLetterSpacing?: number;
    uiScale?: number;
    glassBlur?: number;
    [key: string]: unknown;
}

export interface LogClass {
    _id: string;
    name: string;
    color?: string;
    icon?: string;
}

export interface Version {
    _id: string;
    name: string;
    projectId?: string | null;
    attributes?: Record<string, string>;
    createTime?: string;
    lastActiveTime?: string;
    progress?: number;
    completeTime?: string | null;
    totalTime?: number;
    taskCount?: number;
    tasks?: Task[];
    __v?: number;
}

export interface Task {
    _id: string;
    name: string;
    attributes?: Record<string, string>;
    children?: Task[];
    childrenIds?: string[];
    parent?: string | null;
    tags?: string[] | null;
    projectId?: string;
    versionId?: string;
    progress?: number;
    createTime?: string;
    updateTime?: string | null;
    lastActiveTime?: string;
    completeTime?: string | null;
    type?: string | null;
    estimatedTime?: number;
    dueTime?: string | null;
    marked?: boolean;
    totalTime?: number;
    __v?: number;
}

export interface Project {
    _id: string;
    id?: string;
    name: string;
    type?: string | null;
    attributes?: Record<string, string>;
    tags?: string[] | null;
    classes?: string[] | null;
    progress?: number;
    createdTime?: string;
    lastActiveTime?: string;
    versions?: Version[];
    lastTasks?: Task[];
    taskCount?: number;
    totalTime?: number;
    __v?: number;
}

export interface Goal {
    _id: string;
    name: string;
    estimatedTime: number;
    granularity: 'day' | 'week' | 'month' | 'year' | string;
    filter?: string | Record<string, unknown>;
    start?: string;
    end?: string;
    halt?: boolean;
    __time?: number;
    __progress?: number;
    __achieveLog?: Log;
    __v?: number;
}

export interface GoalAchievement {
    _id: string;
    goalId: string;
    date: string;
    time: number;
    progress: number;
    achieveTime?: string;
    updateTime?: string;
    goal?: Goal;
}

export interface Log {
    _id: string;
    date: string;
    start: string;
    end: string;
    len: number;
    content: string;
    origin: string;
    classes: string[];
    tags: string[] | null;
    project?: Project | string | null;
    task?: Task | string | null;
    version?: Version | string | null;
    signs?: string[];
    peoples?: string[];
    estimatedTime?: number | null;
    estimateStart?: string | null;
    estimateEnd?: string | null;
    type?: number;
    progress?: Record<string, number | null>;
    __v?: number;
}

export interface Tag {
    _id: string;
    name: string;
    createTime?: string;
    lastActiveTime?: string;
}

export interface Person {
    _id: string;
    name?: string;
    relations?: string[];
    lastActiveTime?: string;
}

export interface Affect {
    _id: string;
    name: string;
    type: 'P' | 'N' | string;
}

export interface AffectRecord {
    _id: string;
    affect: string;
    score: number;
    createTime: string;
}

export interface SleepStat {
    _id?: string;
    result: {
        date: string;
        sleepTime: number;
        sleepMoment?: string;
        wakeMoment?: string;
    };
}

export interface AggregateBucket {
    _id: string | null;
    totalTime: number;
    logs?: Log[];
}

export interface LogQuery {
    start?: string;
    end?: string;
    date?: string;
    startTime?: string;
    endTime?: string;
    skip?: number;
    limit?: number;
    sort?: string;
    populate?: boolean;
    sum?: boolean;
    group?: string;
    count?: boolean;
    classes?: string;
    tags?: string;
    projects?: string;
    versions?: string;
    tasks?: string;
    peoples?: string;
    len?: string;
    fields?: string;
    [key: string]: QueryValue;
}

export interface TaskQuery {
    status?: 'doing' | 'done' | string;
    start?: string;
    end?: string;
    parent?: 'null' | string;
    populate?: boolean;
    calculateTimeConsume?: boolean;
    populateFields?: string;
    hierarchy?: number;
    limit?: number;
    skip?: number;
    [key: string]: QueryValue;
}

/* ----------------------------- API methods -------------------------------- */

export const fetchAppInfo = () => apiGet<AppInfo>('/appInfo');
export const fetchSettings = () => apiGet<AppSettings>('/settings');
export const saveSettings = (settings: Partial<AppSettings>) => apiPost<{ success: boolean }>('/settings', settings);
export const fetchClasses = () => apiGet<LogClass[]>('/classes');
export const updateClass = (id: string, data: Partial<LogClass>) =>
    apiPost<LogClass>(`/classes/${encodeURIComponent(id)}`, data);
export const deleteClass = (id: string) => apiDelete<LogClass>(`/classes/${encodeURIComponent(id)}`);

export const fetchLogs = (params?: LogQuery) => apiGet<Log[]>('/logs', params);
export const fetchLogsAggregate = (params: LogQuery) => apiGet<AggregateBucket[]>('/logs', params);
export const fetchLogCount = (params: LogQuery) => apiGet<{ count: number }>('/logs', { ...params, count: true });
export const fetchClassifyLogs = (params?: LogQuery) => apiGet<Project[]>('/classifyLogs', params);
export const fetchLogContent = (date: string) => apiGet<{ date: string; fileContent: string }>(`/logContents/${date}`);
export const writeLogContent = (date: string, content: string) =>
    apiPost<{ success: boolean }>(`/logContents/${date}`, { content });
export const importLogContent = (date: string, logContent: string) =>
    apiPost<{ success: boolean }>('/importLogContent', { date, logContent });
export const checkLogContent = (params: { start: string; end: string }) =>
    apiGet<Array<Record<string, unknown>>>('/checkLogContent', params);

export const fetchStats = (params: { start: string; end: string; fields?: string }) =>
    apiGet<Record<string, any>>('/stats', params);
export const fetchWakeAndSleep = (params: { start: string; end: string; group?: string }) =>
    apiGet<{ wake: Array<{ start: string; date: string }>; sleep: Array<{ start: string; date: string }> }>(
        '/wakeAndSleep',
        params
    );
export const fetchSleepLength = (params: { start: string; end: string; mean?: boolean; sum?: boolean }) =>
    apiGet<SleepStat[] | { mean: number } | { total: number }>('/sleepLength', params);
export const fetchSleepPeriods = (params: { start: string; end: string }) =>
    apiGet<Array<{ date: string; sleepMoment: string; wakeMoment: string; sleepTime: number }>>(
        '/sleepPeriods',
        params
    );

export const fetchTasks = (params?: TaskQuery) => apiGet<Task[]>('/tasks', params);
export const createTask = (task: Partial<Task>) => apiPost<Task>('/tasks', task);
export const fetchTask = (id: string) => apiGet<Task>(`/tasks/${id}`);
export const updateTask = (id: string, data: Record<string, unknown>) => apiPost<Task>(`/tasks/${id}`, data);
export const deleteTask = (id: string) => apiDelete<{ success: boolean }>(`/tasks/${id}`);
export const countTasks = (params?: TaskQuery) => apiGet<{ count: number }>('/countTasks', params);
export const fetchTaskCountTrend = (params?: QueryParams) =>
    apiGet<Array<Record<string, unknown>>>('/taskCountTrend', params);

export const fetchGoals = () => apiGet<Goal[]>('/goals');
export const globalSearch = (q: string) =>
    apiGet<{ logs: Log[]; projects: Project[]; tasks: Task[] }>('/search', { q });
export const createGoal = (goal: Partial<Goal>) => apiPost<Goal>('/goals', goal);
export const updateGoal = (goal: Partial<Goal> & { _id: string }) => apiPost<Goal>(`/goals/${goal._id}`, goal);
export const deleteGoal = (id: string) => apiDelete<Goal>(`/goals/${id}`);
export const fetchAchieveGoal = (date: string, includeUpdate = false) =>
    apiGet<GoalAchievement[]>('/achieveGoal', { date, includeUpdate: includeUpdate ? 'true' : undefined });

export const fetchProjects = (params?: QueryParams) => apiGet<Project[]>('/projects', params);
export const fetchProject = (id: string) => apiGet<Project>(`/projects/${id}`);
export const createProject = (project: Partial<Project>) => apiPost<Project>('/projects', project);
export const deleteProject = (id: string) => apiDelete<{ success: boolean }>(`/projects/${id}`);
export const fetchVersions = (params?: QueryParams) => apiGet<Version[]>('/versions', params);
export const createVersion = (version: Partial<Version>) => apiPost<Version>('/versions', version);
export const updateVersion = (id: string, data: Partial<Version>) => apiPost<Version>(`/versions/${id}`, data);
export const deleteVersion = (id: string) => apiDelete<{ success: boolean }>(`/versions/${id}`);
export const fetchTags = () => apiGet<Tag[]>('/tags');
export const fetchPeoples = () => apiGet<Person[]>('/peoples');
export const fetchAffects = () => apiGet<Record<'P' | 'N', Affect[]>>('/affects');
export const createAffect = (affect: { name: string; type: 'P' | 'N' }) => apiPost<Affect>('/affects', affect);
export const createAffectRecords = (scores: Record<string, number>) =>
    apiPost<AffectRecord[]>('/affectRecords', scores);
export const fetchAffectRecords = (params: { from: string; to: string; affectId?: string }) =>
    apiGet<AffectRecord[]>('/affectRecords', params);
export const fetchRoutine = (params: { start: string; end: string }) =>
    apiGet<{ project: unknown[]; classes: unknown[]; tags: unknown[]; task: unknown[]; version: unknown[] }>(
        '/routine',
        params
    );
export const fetchCalendars = () => apiGet<unknown[]>('/calendars');
