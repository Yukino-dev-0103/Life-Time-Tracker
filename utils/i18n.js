'use strict';

/**
 * Lightweight i18n helper for Life Time Tracker (zh / en).
 * - Persists the selected language in localStorage
 * - Notifies subscribers when the language changes
 * - `t(key, params)` interpolates `{name}` placeholders
 */

var moment = require('moment');
require('moment/locale/zh-cn');

var STORAGE_KEY = 'ltt-language';
var DEFAULT_LANGUAGE = 'en';

var messages = {
    en: {
        'brand.subtitle': 'Personal analytics',

        'header.lab': 'Lab',
        'header.logCheck': 'Check log files',
        'header.configs': 'Application settings',
        'header.debug': 'Developer tools',
        'header.fullscreen': 'Fullscreen',
        'header.exitFullscreen': 'Exit fullscreen',
        'header.close': 'Close window',
        'header.back': 'Back',
        'header.forward': 'Forward',
        'header.language': 'Switch language',
        'header.langZh': '中',
        'header.langEn': 'EN',

        'nav.dashboard': 'Dashboard',
        'nav.reports': 'Reports',
        'nav.logs': 'Logs',
        'nav.projects': 'Projects',
        'nav.tasks': 'Tasks',
        'nav.editor': 'Editor',
        'nav.affects': 'Affects',
        'nav.goals': 'Goals',
        'nav.calendar': 'Calendar',
        'nav.routine': 'Routine',

        'common.loading': 'loading',
        'common.close': 'Close',
        'common.save': 'Save',
        'common.cancel': 'Cancel',
        'common.apply': 'Apply',

        'dashboard.recentActivity': 'Recent Activity',
        'dashboard.yesterdayGoal': 'Yesterday Goal Achievement',
        'dashboard.classDistribution': "All Time's Class distribution",
        'dashboard.sportHeatmap': 'Sport Cal-Heatmap',
        'dashboard.meditation': 'Meditation',
        'dashboard.thinking': 'Thinking',
        'dashboard.sleepPeriod': 'Sleep Period',
        'dashboard.sleepTitle': "Last 30 Day's Sleep Period",
        'dashboard.doing': 'Doing',
        'dashboard.done': 'Done',
        'dashboard.noTask': 'No tasks',
        'dashboard.tab.yesterday': 'Yesterday',
        'dashboard.tab.today': 'Today',
        'dashboard.tab.weekly': 'Weekly',
        'dashboard.tab.lastThreeDay': 'Last Three Day',
        'dashboard.tab.lastSevenDays': 'Last Seven Days',
        'dashboard.tab.monthly': 'Monthly',
        'dashboard.tab.lastMonth': 'Last Month',
        'dashboard.empty.noSport': 'no sport data',
        'dashboard.filled.sport': '{date} exercised {count} minutes',
        'dashboard.empty.noMeditate': 'do not meditate this day',
        'dashboard.filled.meditate': '{date} meditate {count}',
        'dashboard.empty.noThink': 'do not think this day',
        'dashboard.filled.think': '{date} think {count}',

        'monthCountdown.heading': 'Total: {total} / Lived: {lived} ({percent})',

        'reports.overview': 'Overview',
        'reports.today': 'Today',
        'reports.weekly': 'Weekly',
        'reports.tags': 'Tag',
        'reports.project': 'Project',
        'reports.relation': 'Relationship',
        'reports.classes': 'Classes',
        'reports.annual': 'Annual',
        'reports.top10Project': 'Top 10 Project',
        'reports.tagTime': 'Tag Time',
        'reports.classTimeTrend': 'Class time trend',
        'reports.tagTimeTrend': 'Tag time trend',
        'reports.projectTimeTrend': 'Project time trend',
        'reports.activeTime': 'Active Time',
        'reports.meanClassTime': 'Mean Class Time',
        'reports.meanProjectTime': 'Mean Top 8 Project Time',
        'reports.todayCompare': 'Today and Yesterday Class Time Compare',
        'reports.tagCloud': 'Tag Cloud',
        'reports.cluster': 'Cluster',
        'reports.rank': 'Rank',
        'reports.pie.name': 'Name',
        'reports.pie.time': 'Time',
        'reports.pie.percent': 'Percent',
        'reports.pie.compare': 'Compare',
        'reports.pie.activity': 'Activity',
        'reports.pie.todayRatio': "Today's share: {percent}%",
        'reports.pie.weekRatio': 'Weekly share: {percent}%',
        'reports.pie.vsYesterday': 'vs yesterday: ',
        'reports.pie.vsWeekMean': 'vs weekly average: ',

        'logs.class': 'Class:',
        'logs.project': 'Project:',
        'logs.version': 'Version:',
        'logs.task': 'Task:',
        'logs.tags': 'Tags:',
        'logs.and': 'And',
        'logs.emptyHint': 'Filter logs by conditions',
        'logs.selectProject': 'Select a project',
        'logs.selectClass': 'Select a class',
        'logs.selectVersion': 'Select a version',
        'logs.selectTask': 'Select a task',
        'logs.empty': 'No logs found!',
        'logs.noData': 'no data',
        'logs.filled': '{date} {count} minutes',
        'logs.col.date': 'Date',
        'logs.col.class': 'Class',
        'logs.col.start': 'Start',
        'logs.col.end': 'End',
        'logs.col.length': 'Length',
        'logs.col.project': 'Project',
        'logs.col.version': 'Version',
        'logs.col.task': 'Task',
        'logs.col.content': 'Content',

        'goals.title': 'Goals',
        'goals.new': 'New Goal',
        'goals.loadFailed': 'Load activity failed',
        'granularity.year': 'year',
        'granularity.month': 'month',
        'granularity.week': 'week',
        'granularity.day': 'day',
        'goalEdit.editTitle': 'Edit Goal',
        'goalEdit.createTitle': 'Create Goal',
        'goalEdit.name': 'Name',
        'goalEdit.namePlaceholder': 'Enter text',
        'goalEdit.estimatedTime': 'Estimated Time',
        'goalEdit.timePlaceholder': 'any time you want',
        'goalEdit.filterConfig': 'Filter Config',
        'goalEdit.filterHelp': 'Use filter to filter the log for the goal',
        'goalEdit.filterHelpTitle': 'Filter Help',
        'goalEdit.displayType': 'Display Type',
        'goalEdit.day': 'Day',
        'goalEdit.week': 'Week',
        'goalEdit.month': 'Month',
        'goalEdit.year': 'Year',

        'settings.tab.app': 'App Settings',
        'settings.tab.energy': 'Energy Settings',
        'settings.tab.classes': 'Classes Settings',
        'settings.basic': 'Basic Settings',
        'settings.name': 'Name',
        'settings.namePlaceholder': 'input your name',
        'settings.birthday': 'Birthday',
        'settings.birthdayPlaceholder': 'your birthday',
        'settings.birthdayHelp': 'Birthday is required for time statistical',
        'settings.startDay': 'Start Day',
        'settings.startDayPlaceholder': 'the first day start using this app',
        'settings.startDayHelp': 'Start date is the first day when you log your activity.',
        'settings.logDir': 'Log file folder',
        'settings.logDirPlaceholder': 'full path',
        'settings.logDirHelp': 'where to save your log file, if you have Dropbox, you may set this option to your Dropbox folder, so you can backup your log data in Dropbox.',
        'settings.advanced': 'Advanced settings',
        'settings.serverPort': 'Server Port',
        'settings.serverPortHelp': 'If server port is occupied, you can change here',
        'settings.energyValue': 'Energy Value',
        'settings.normalCost': 'Normal Cost',
        'settings.perHour': 'Per Hour',
        'settings.energyConfig': 'Energy Config',
        'settings.code': 'Code',
        'settings.icon': 'Icon',
        'settings.description': 'Description',
        'settings.descriptionPlaceholder': 'log class description.',
        'settings.color': 'Color',
        'settings.changeSuccess': 'Change setting success!',
        'settings.changeFailed': 'Change setting failed',
        'settings.deleteClassFailed': 'delete log class failed!',

        'projects.filterByName': 'Filter with project name',
        'projects.searchPlaceholder': 'name / class / tag',
        'projects.overDue': 'Over Due',
        'projects.dueSoon': 'Due Soon',
        'projects.dueSoonIn': 'Due soon in',
        'projects.tomorrow': 'tomorrow',
        'projects.days': '{count} days',
        'projects.ofLast30Days': 'of Last 30 days',
        'projects.markedTasks': 'Marked Tasks',
        'projects.showDone': 'Show Done',
        'projects.doingTasksOf': 'Doing tasks of',
        'projects.noDoingTask': 'No Doing Task.',
        'projects.statistic': 'statistic',
        'projects.treeMap': 'TreeMap',
        'projects.noTask': 'No Task. Simple life.',
        'projects.versions': 'Versions',
        'projects.tagsCount': 'Tags',
        'projects.classes': 'Classes',
        'projects.total': 'Total',
        'projects.doing': 'Doing',
        'projects.done': 'Done',
        'projects.versionBar': 'Version Bar',
        'projects.top10List': 'Top 10 List',
        'projects.taskTrend': 'Task Trend',
        'projects.count': 'Count: {count}, ',
        'projects.time': 'Time: {time}',
        'projects.all': 'All',
        'projects.oneWeek': '1 week',
        'projects.notActive': 'Doing tasks not active',
        'projects.version': 'version',
        'projects.deleteProject': 'delete project',

        'taskDetail.estimated': 'Estimated',
        'taskDetail.deferUntil': 'Defer until',
        'taskDetail.complete': 'Complete',
        'taskDetail.dueTime': 'Due Time',
        'taskDetail.created': 'Created',
        'taskDetail.update': 'Update',
        'taskDetail.correct': 'correct',
        'task.willDue': 'will due {time} at {at}',
        'task.overDue': 'due {time} at {at}',
        'task.lastActive': 'last active',
        'task.completedTime': 'completed time',
        'task.createTime': 'create time',
        'task.totalTime': 'total time',

        'editor.moreDetail': 'More Detail',
        'editor.gotoTitle': 'Goto any day',
        'editor.goto': 'Goto',
        'editor.projects': 'Projects',
        'editor.searchHere': 'search here',
        'editor.today': 'today',
        'editor.yesterday': 'yesterday',
        'editor.thisWeek': 'this week',
        'editor.thisMonth': 'this month',
        'editor.last3Days': 'last three days',
        'editor.last7Days': 'last seven days',
        'editor.last15Days': 'last fifteen days',
        'editor.lastMonth': 'last month',
        'editor.copy': 'Copy',
        'editor.shortcuts': 'Shortcuts',
        'editor.logExample': 'Log Example',
        'editor.projectAchievement': 'Project Today Achievement',
        'editor.versionAchievement': 'Version Today Achievement',
        'editor.taskAchievement': 'Task Today Achievement',
        'editor.projectLabel': 'project:',
        'editor.versionLabel': 'version:',
        'editor.taskLabel': 'task:',
        'editor.finishTask': 'Finish task: {count}',
        'editor.totalTime': 'Total time: {time}',
        'editor.estimatedTime': 'Estimated Time: {time}',

        'affects.title': 'Mood',
        'affects.newRecord': 'New Record',
        'affects.positive': 'Positive',
        'affects.negative': 'Negative',
        'affects.modalTitle': 'Record Mood',
        'affects.addNew': 'Add New Affect',
        'affects.loadFailed': 'Failed to load',

        'routine.tags': 'Tags Routine',
        'routine.task': 'Task Routine',
        'routine.project': 'Project Routine',
        'routine.version': 'Version Routine',

        'logCheck.start': 'Start',
        'logCheck.stop': 'Stop',

        'lab.multiDayPie': 'Multi-day Pie',
        'lab.lifeClass': 'Life Class Chart',
        'lab.sunburst': 'Sunburst',

        'footer.estimatedCost': 'estimated time cost',
        'footer.realCost': 'real time cost',
        'heatmap.currentStreak': 'Current Streak: {count}',
        'heatmap.longestStreak': 'Longest Streak: {count}',
        'heatmap.lastActive': 'last active: {time}',
        'heatmap.noData': 'No data',
        'dashboard.sleepLength': 'Sleep Length',
        'year.title': '{year} Annual Report',
        'year.basicData': 'Basic Life Data',
        'year.classShare': 'Time Share by Class',
        'year.classPie': 'Time Distribution by Class',
        'year.tagChart': 'Tag Chart',
        'year.top30Tags': 'Top 30 Tags',
        'year.top20Projects': 'Top 20 Projects by Time',
        'year.relationships': 'Relationships',
        'year.relationshipsDesc': 'Relationships with other people in {year}',
        'year.achievements': 'Achievements',
        'year.entertainment': 'Entertainment',
        'year.entertainmentDesc': 'Time spent watching TV, shows, etc.',
        'year.emotional': 'Emotional Life',
        'year.emotionalDesc': 'Time spent with family, partner, and friends'
    },

    zh: {
        'brand.subtitle': '个人时间分析',

        'header.lab': '实验室',
        'header.logCheck': '检查日志文件',
        'header.configs': '应用设置',
        'header.debug': '开发者工具',
        'header.fullscreen': '全屏',
        'header.exitFullscreen': '退出全屏',
        'header.close': '关闭窗口',
        'header.back': '后退',
        'header.forward': '前进',
        'header.language': '切换语言',
        'header.langZh': '中',
        'header.langEn': 'EN',

        'nav.dashboard': '仪表盘',
        'nav.reports': '报告',
        'nav.logs': '日志',
        'nav.projects': '项目',
        'nav.tasks': '任务',
        'nav.editor': '编辑器',
        'nav.affects': '情绪',
        'nav.goals': '目标',
        'nav.calendar': '日历',
        'nav.routine': '日常',

        'common.loading': '加载中',
        'common.close': '关闭',
        'common.save': '保存',
        'common.cancel': '取消',
        'common.apply': '应用',

        'dashboard.recentActivity': '最近活动',
        'dashboard.yesterdayGoal': '昨日目标达成',
        'dashboard.classDistribution': '全时段分类分布',
        'dashboard.sportHeatmap': '运动日历热力图',
        'dashboard.meditation': '冥想',
        'dashboard.thinking': '思考',
        'dashboard.sleepPeriod': '睡眠周期',
        'dashboard.sleepTitle': '最近 30 天睡眠周期',
        'dashboard.doing': '进行中',
        'dashboard.done': '已完成',
        'dashboard.noTask': '没有任务',
        'dashboard.tab.yesterday': '昨天',
        'dashboard.tab.today': '今天',
        'dashboard.tab.weekly': '本周',
        'dashboard.tab.lastThreeDay': '最近三天',
        'dashboard.tab.lastSevenDays': '最近七天',
        'dashboard.tab.monthly': '本月',
        'dashboard.tab.lastMonth': '上月',
        'dashboard.empty.noSport': '暂无运动数据',
        'dashboard.filled.sport': '{date} 运动时间 {count} 分钟',
        'dashboard.empty.noMeditate': '当天没有冥想',
        'dashboard.filled.meditate': '{date} 冥想 {count}',
        'dashboard.empty.noThink': '当天没有思考记录',
        'dashboard.filled.think': '{date} 思考 {count}',

        'monthCountdown.heading': '总计：{total} 个月 / 已度过：{lived} ({percent})',

        'reports.overview': '总览',
        'reports.today': '今日',
        'reports.weekly': '周报',
        'reports.tags': '标签',
        'reports.project': '项目',
        'reports.relation': '关系',
        'reports.classes': '分类',
        'reports.annual': '年度',
        'reports.top10Project': '项目时间 Top 10',
        'reports.tagTime': '标签时长',
        'reports.classTimeTrend': '分类时长趋势',
        'reports.tagTimeTrend': '标签时长趋势',
        'reports.projectTimeTrend': '项目时长趋势',
        'reports.activeTime': '活跃时间',
        'reports.meanClassTime': '平均分类时长',
        'reports.meanProjectTime': '平均项目时长 Top 8',
        'reports.todayCompare': '今日与昨日分类时长对比',
        'reports.tagCloud': '标签云',
        'reports.cluster': '聚类',
        'reports.rank': '排行',
        'reports.pie.name': '名称',
        'reports.pie.time': '时长',
        'reports.pie.percent': '占比',
        'reports.pie.compare': '对比',
        'reports.pie.activity': '活动',
        'reports.pie.todayRatio': '今日占比：{percent}%',
        'reports.pie.weekRatio': '一周占比：{percent}%',
        'reports.pie.vsYesterday': '较昨日：',
        'reports.pie.vsWeekMean': '较本周平均：',

        'logs.class': '分类：',
        'logs.project': '项目：',
        'logs.version': '版本：',
        'logs.task': '任务：',
        'logs.tags': '标签：',
        'logs.and': '且',
        'logs.emptyHint': '通过条件查找日志',
        'logs.selectProject': '选择项目',
        'logs.selectClass': '选择分类',
        'logs.selectVersion': '选择版本',
        'logs.selectTask': '选择任务',
        'logs.empty': '找不到日志！',
        'logs.noData': '暂无数据',
        'logs.filled': '{date} {count} 分钟',
        'logs.col.date': '日期',
        'logs.col.class': '分类',
        'logs.col.start': '开始',
        'logs.col.end': '结束',
        'logs.col.length': '时长',
        'logs.col.project': '项目',
        'logs.col.version': '版本',
        'logs.col.task': '任务',
        'logs.col.content': '内容',

        'goals.title': '目标',
        'goals.new': '新建目标',
        'goals.loadFailed': '加载活动失败',
        'granularity.year': '年',
        'granularity.month': '月',
        'granularity.week': '周',
        'granularity.day': '日',
        'goalEdit.editTitle': '编辑目标',
        'goalEdit.createTitle': '新建目标',
        'goalEdit.name': '名称',
        'goalEdit.namePlaceholder': '请输入名称',
        'goalEdit.estimatedTime': '预计时长',
        'goalEdit.timePlaceholder': '任意时间格式',
        'goalEdit.filterConfig': '过滤配置',
        'goalEdit.filterHelp': '使用过滤条件来筛选目标对应的日志',
        'goalEdit.filterHelpTitle': '过滤帮助',
        'goalEdit.displayType': '展示类型',
        'goalEdit.day': '日',
        'goalEdit.week': '周',
        'goalEdit.month': '月',
        'goalEdit.year': '年',

        'settings.tab.app': '应用设置',
        'settings.tab.energy': '精力设置',
        'settings.tab.classes': '分类设置',
        'settings.basic': '基础设置',
        'settings.name': '姓名',
        'settings.namePlaceholder': '输入你的名字',
        'settings.birthday': '生日',
        'settings.birthdayPlaceholder': '你的生日',
        'settings.birthdayHelp': '生日用于时间统计',
        'settings.startDay': '开始日期',
        'settings.startDayPlaceholder': '开始使用本应用的第一天',
        'settings.startDayHelp': '开始日期是你记录活动的第一天。',
        'settings.logDir': '日志文件夹',
        'settings.logDirPlaceholder': '完整路径',
        'settings.logDirHelp': '日志文件保存位置。如果你使用 Dropbox，可以设置为 Dropbox 文件夹以便备份日志数据。',
        'settings.advanced': '高级设置',
        'settings.serverPort': '服务端口',
        'settings.serverPortHelp': '如果服务端口被占用，可以在这里修改',
        'settings.energyValue': '精力值',
        'settings.normalCost': '一般消耗',
        'settings.perHour': '每小时',
        'settings.energyConfig': '精力配置',
        'settings.code': '代码',
        'settings.icon': '图标',
        'settings.description': '描述',
        'settings.descriptionPlaceholder': '分类描述',
        'settings.color': '颜色',
        'settings.changeSuccess': '设置修改成功！',
        'settings.changeFailed': '设置修改失败',
        'settings.deleteClassFailed': '删除分类失败！',

        'projects.filterByName': '按项目名称筛选',
        'projects.searchPlaceholder': '名称 / 分类 / 标签',
        'projects.overDue': '已逾期',
        'projects.dueSoon': '即将到期',
        'projects.dueSoonIn': '到期范围',
        'projects.tomorrow': '明天',
        'projects.days': '{count} 天',
        'projects.ofLast30Days': '最近 30 天内',
        'projects.markedTasks': '已标记任务',
        'projects.showDone': '显示已完成',
        'projects.doingTasksOf': '进行中的任务',
        'projects.noDoingTask': '没有进行中的任务。',
        'projects.statistic': '统计',
        'projects.treeMap': '树图',
        'projects.noTask': '没有任务，享受简单生活。',
        'projects.versions': '版本',
        'projects.tagsCount': '标签',
        'projects.classes': '分类',
        'projects.total': '总计',
        'projects.doing': '进行中',
        'projects.done': '已完成',
        'projects.versionBar': '版本分布',
        'projects.top10List': 'Top 10 列表',
        'projects.taskTrend': '任务趋势',
        'projects.count': '数量：{count}，',
        'projects.time': '时长：{time}',
        'projects.all': '全部',
        'projects.oneWeek': '1 周',
        'projects.notActive': '未活跃的进行中任务',
        'projects.version': '版本',
        'projects.deleteProject': '删除项目',

        'taskDetail.estimated': '预计',
        'taskDetail.deferUntil': '推迟至',
        'taskDetail.complete': '完成',
        'taskDetail.dueTime': '截止时间',
        'taskDetail.created': '创建时间',
        'taskDetail.update': '更新时间',
        'taskDetail.correct': '校正',
        'task.willDue': '将于 {at} 到期（{time}）',
        'task.overDue': '已于 {at} 逾期（{time}）',
        'task.lastActive': '最近活跃',
        'task.completedTime': '完成时间',
        'task.createTime': '创建时间',
        'task.totalTime': '总时长',

        'editor.moreDetail': '更多详情',
        'editor.gotoTitle': '跳转到任意日期',
        'editor.goto': '跳转',
        'editor.projects': '项目',
        'editor.searchHere': '搜索...',
        'editor.today': '今天',
        'editor.yesterday': '昨天',
        'editor.thisWeek': '本周',
        'editor.thisMonth': '本月',
        'editor.last3Days': '最近三天',
        'editor.last7Days': '最近七天',
        'editor.last15Days': '最近十五天',
        'editor.lastMonth': '上个月',
        'editor.copy': '复制',
        'editor.shortcuts': '快捷键',
        'editor.logExample': '日志示例',
        'editor.projectAchievement': '今日项目进展',
        'editor.versionAchievement': '今日版本进展',
        'editor.taskAchievement': '今日任务进展',
        'editor.projectLabel': '项目：',
        'editor.versionLabel': '版本：',
        'editor.taskLabel': '任务：',
        'editor.finishTask': '完成任务：{count}',
        'editor.totalTime': '总时长：{time}',
        'editor.estimatedTime': '预计时长：{time}',

        'affects.title': '情绪管理',
        'affects.newRecord': '新建记录',
        'affects.positive': '积极',
        'affects.negative': '消极',
        'affects.modalTitle': '记录情绪',
        'affects.addNew': '添加新的情绪',
        'affects.loadFailed': '加载失败',

        'routine.tags': '标签常规',
        'routine.task': '任务常规',
        'routine.project': '项目常规',
        'routine.version': '版本常规',

        'logCheck.start': '开始',
        'logCheck.stop': '停止',

        'lab.multiDayPie': '多日 Pie 图',
        'lab.lifeClass': '生活 Class 图',
        'lab.sunburst': 'Sunburst 图',

        'footer.estimatedCost': '预计耗时',
        'footer.realCost': '实际耗时',
        'heatmap.currentStreak': '当前连续：{count} 天',
        'heatmap.longestStreak': '最长连续：{count} 天',
        'heatmap.lastActive': '上次活跃：{time}',
        'heatmap.noData': '暂无数据',
        'dashboard.sleepLength': '睡眠时长',
        'year.title': '{year} 年度报告',
        'year.basicData': '基本生活数据',
        'year.classShare': '各个类别的时间比例',
        'year.classPie': '时间分类饼图',
        'year.tagChart': 'Tag 标签图',
        'year.top30Tags': 'Tag 前 30 强',
        'year.top20Projects': '投入时间最多的 20 个项目',
        'year.relationships': '人际关系',
        'year.relationshipsDesc': '通过时间的维度来展示 {year} 这一年我与其他人的关系',
        'year.achievements': '成就',
        'year.entertainment': '娱乐',
        'year.entertainmentDesc': '看电视、看美剧等花费的时间',
        'year.emotional': '情感生活',
        'year.emotionalDesc': '花在家人、恋爱和朋友聚会上的时间'
    }
};

function detectLanguage() {
    try {
        var saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved === 'zh' || saved === 'en') {
            return saved;
        }
    } catch (e) {
        // ignore storage errors
    }
    var navLang = (typeof navigator !== 'undefined' && (navigator.language || navigator.userLanguage)) || DEFAULT_LANGUAGE;
    return navLang.toLowerCase().indexOf('zh') === 0 ? 'zh' : DEFAULT_LANGUAGE;
}

var currentLanguage = detectLanguage();
var listeners = [];

function applyDocumentLanguage() {
    try {
        if (typeof document !== 'undefined' && document.documentElement) {
            document.documentElement.lang = currentLanguage === 'zh' ? 'zh-CN' : 'en';
        }
    } catch (e) {
        // ignore
    }
    try {
        var momentLocale = currentLanguage === 'zh' ? 'zh-cn' : 'en';
        if (typeof moment.locale === 'function') {
            moment.locale(momentLocale);
        } else if (typeof moment.lang === 'function') {
            moment.lang(momentLocale);
        }
    } catch (e) {
        // ignore
    }
}

applyDocumentLanguage();

module.exports = {
    getLanguage: function () {
        return currentLanguage;
    },

    setLanguage: function (lang) {
        if (lang !== 'zh' && lang !== 'en') {
            return;
        }
        if (lang === currentLanguage) {
            return;
        }
        currentLanguage = lang;
        try {
            window.localStorage.setItem(STORAGE_KEY, currentLanguage);
        } catch (e) {
            // ignore storage errors
        }
        applyDocumentLanguage();
        listeners.slice().forEach(function (listener) {
            try {
                listener(currentLanguage);
            } catch (e) {
                if (typeof console !== 'undefined') {
                    console.error(e);
                }
            }
        });
    },

    toggle: function () {
        this.setLanguage(currentLanguage === 'zh' ? 'en' : 'zh');
    },

    onChange: function (listener) {
        if (typeof listener === 'function') {
            listeners.push(listener);
        }
        return listener;
    },

    offChange: function (listener) {
        var index = listeners.indexOf(listener);
        if (index >= 0) {
            listeners.splice(index, 1);
        }
    },

    t: function (key, params) {
        var dict = messages[currentLanguage] || messages[DEFAULT_LANGUAGE];
        var template = dict[key];
        if (template === undefined) {
            template = messages[DEFAULT_LANGUAGE][key];
        }
        if (template === undefined) {
            template = key;
        }
        if (!params) {
            return template;
        }
        return String(template).replace(/\{(\w+)\}/g, function (match, name) {
            return params[name] !== undefined ? params[name] : match;
        });
    }
};
