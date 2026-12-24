# API 契约清单（阶段 0 基线）

> 来源：`packages/tracker/server/main.js` 与 `utils/DataAPI.js`。
> 桌面端通过 `Ltt.serverPort`（默认 24763，见 `packages/tracker/conf/defaultSettings.json`）访问本机 tracker 服务；浏览器开发模式通过 `server.js`（3000 端口）代理到 API。
> 阶段 2 升级后端时，以下路径、参数与响应结构必须保持不变（或先改本清单并同步前端）。

## 基础信息

- 基地址：`http://localhost:<serverPort>`（默认 24763）
- 数据格式：JSON；日期参数格式 `YYYY-MM-DD`，区间参数为 `start` / `end`
- 数据库：`mongodb://localhost/lifeTimeTracker`

## 核心接口

| 方法 | 路径 | 前端调用（DataAPI） | 说明 |
|---|---|---|---|
| GET | `/appInfo` | `getAppInfo` | 项目/任务/日志数量统计 |
| GET | `/settings` | `Settings.load` | 读取用户设置 |
| POST | `/settings` | `Settings.save` | 保存用户设置（触发端口变更重启等） |
| GET | `/logContents/:date` | `getLogContent` | 读取某天日志文件内容 |
| POST | `/logContents/:date` | `writeLogContent` | 写入某天日志文件 |
| GET | `/checkLogContent` | `checkLogContent` | 日志内容校验 |
| POST | `/importLogContent` | `importLogContent` | 导入日志内容到数据库 |
| GET | `/importByDate` | `importByDate` | 按日期范围导入日志 |
| POST | `/backUpLogFile` | `backUpLogFile` | 备份日志文件 |
| GET | `/backUpLogFileByDate` | `backUpLogFileByDate` | 按日期备份 |
| GET | `/logs/:year?/:month?/:day?` | `Log.load` | 日志查询（支持 `sum`、`group`、`skip`、`limit` 等） |
| GET | `/classifyLogs/:year?/:month?/:day?` | `Log.classify` | 日志分类聚合 |
| GET | `/stats/:year?/:month?/:day?` | `Stat.load` | 统计查询 |
| GET | `/stat` | `Stat.loadv1` | 旧版统计接口 |
| GET | `/wakeAndSleep` | `Stat.wakeAndSleep` | 起床/入睡时间 |
| GET | `/sleepLength` | `Stat.sleepLength` | 睡眠时长 |
| GET | `/classes`、`/classes/:id` | `Class.load/update/delete` | 分类读写 |
| GET | `/projects`、`/projects/:id` | `Project.load/get` | 项目查询 |
| DELETE | `/projects/:id` | `deleteProject` | 删除项目 |
| GET | `/versions`、`/versions/:id` | `Version.load/get` | 版本查询 |
| DELETE | `/versions/:id` | `Version.delete` | 删除版本 |
| GET | `/tasks`、`/tasks/:id` | `Task.load/get` | 任务查询（`status` 等筛选） |
| POST | `/tasks/:id` | `Task.update` | 更新任务 |
| DELETE | `/tasks/:id` | `Task.delete` | 删除任务 |
| GET | `/taskCountTrend` | `Task.trend` | 任务数量趋势 |
| GET | `/countTasks` | `Task.count` | 任务计数 |
| GET | `/tags` | `Tag.load` | 标签列表 |
| GET | `/peoples` | `People.load` | 人员列表 |
| GET | `/goals` | `Goal.load` | 目标列表 |
| POST | `/goals` | `Goal.create` | 创建目标 |
| POST | `/goals/:id` | `Goal.update` | 更新目标 |
| DELETE | `/goals/:id` | `Goal.destroy` | 删除目标 |
| GET | `/achieveGoal` | `achieveGoal` | 目标达成情况 |
| GET | `/affects` | `Affect.load` | 情绪列表 |
| POST | `/affects` | `Affect.create` | 创建情绪 |
| GET | `/affectRecords` | `AffectRecord.load` | 情绪记录 |
| POST | `/affectRecords` | `AffectRecord.create` | 创建情绪记录 |
| GET | `/calendars` | `calendar` | 日历数据 |
| GET | `/sleepPeriods` | — | 睡眠时段 |
| GET | `/routine` | `Routine.load` | 日常任务 |
| GET | `/classesTrend` | — | 分类趋势 |
| GET | `/checkSyncStatus` | `checkSyncStatus` | 同步状态 |
| GET | `/syncNote` | — | Evernote 同步 |
| GET | `/exportNote` | — | 导出 |
| GET | `/actions/:actionName` | — | 执行动作（非核心） |

## 响应快照基线状态

- [✓] 使用脱敏样例日志导入数据并录制关键接口响应快照（`tests/fixtures/expected/api/`，脚本 `scripts/record-api-snapshots.js`）
  - 已录制：`/appInfo`、`/settings`、`/classes`、`/projects`、`/versions`、`/tasks?status=doing|done`、`/tags`、`/peoples`、`/goals`、`/logs`（day/sum/group/classify/heatmap）、`/stats`（day/year）、`/sleepLength`、`/sleepPeriods`、`/affects`、`/affectRecords`、`/routine`、`/checkLogContent`、`/calendars`、`/countTasks`、`/classesTrend`、`/achieveGoal`
  - 未录制（当前 500 或需进一步确认参数）：`/tasks`（无 status）、`/tasks?list=true`、`/wakeAndSleep`、`/checkSyncStatus`
- [✓] 固定日期基准：`2015-08-01`（与日志 fixture 一致）
- 验证命令：`LTT_API_SNAPSHOT=1 node --test tests/api-snapshot.test.js`（全部已录制接口通过）
- 数据来源：通过 `POST /importLogContent` 导入 `tests/fixtures/logs/2015-08-01.md`，另通过 API 创建 2 个 Goal、2 个 Affect 与 1 组 AffectRecord。
