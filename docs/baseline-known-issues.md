# 基线已知问题清单（阶段 0 记录）

> 在重构开始前通过代码审查、基线测试执行与本地探测记录。修复状态会随进度更新。

## 阶段 0 已修复

| 问题 | 位置 | 说明 | 验证 |
|---|---|---|---|
| 写入日志文件时月/日未补零，与读取路径不一致 | `node_modules/tracker/logFileHelper.js` | `writeLogFile` 原先用未补零的 `date.split('-')` 生成目录（如 `2015/8/1.md`），`readLogFiles` 读取 `2015/08/01.md`，导致写入后读不回 | `tests/logfile-scanner-stats.test.js` 中“非补零日期写入后按补零日期读取一致”用例 |
| `logDir` 中的 `~` 不展开、读写相对路径解析规则不一致 | `node_modules/tracker/logFileHelper.js` | 统一为 `resolveLogDir()`：展开 `~` 为 `os.homedir()`；绝对路径直接使用；相对路径相对 `process.cwd()` | 读写回环与 scanner 测试 |
| `serverPort` 配置不一致 | `conf/config.js` vs `node_modules/tracker/conf/defaultSettings.json` | 原 `conf/config.js` 的 `server` 为 `http://localhost:3333`，实际默认端口为 `24763`；已对齐为 `24763`（`server.js` 开发代理仍写死 3333，阶段 2 处理） | 静态检查 |

## 尚未解决（重构前基线记录）

| 问题 | 位置 | 说明 | 计划处理阶段 |
|---|---|---|---|
| `menubar.createMacBuiltin` 为 macOS 专属 API | `nw/initNW.js` | Windows 上运行风险 | 阶段 1 适配层 |
| 脚本引用大小写错误 `nw/initNw.js` | `index.src.html` | Windows 不敏感可运行，但应修正 | 阶段 1 |
| `tracker` / `ltt-sdk` / `ltt-nw` 放在 `node_modules` 内且被 git 跟踪 | `node_modules/` | 本地配置易丢失、依赖管理混乱 | 阶段 2 迁移 workspace |
| `conf/userSettings.json` 等本地配置位于忽略目录 | `node_modules/tracker/conf/` | 端口、日志目录等本地修改不受版本控制 | 阶段 2 |
| `server.js` 开发代理写死 `localhost:3333` | `server.js` | 与默认 `serverPort=24763` 不一致 | 阶段 2 清理/改造 |
| `wake`/`sleep` 标志在解析结果中重复 | `tracker/helper.js` 基线快照 | 快照中 `7:30 \`wake\`` 的 `signs` 为 `["wake","wake"]`，需确认是否预期行为 | 阶段 3 前确认 |
| bson 原生扩展在当前 Node 24 下 ABI 不兼容，回退纯 JS | `node_modules/bson` | 启动时有告警但不影响解析测试；旧 NW.js 0.12 与 Node 24 ABI 均不匹配 | 阶段 2 升级 Mongoose 后消除 |
| tracker server 在无 MongoDB 时直接抛出连接错误退出 | `tracker/model/db.js` | `node node_modules/tracker/ltt.js server` 因连接失败抛错；需要 MongoDB 才能真实启动 | 阶段 2 增加友好错误提示；阶段 0 先安装/准备 MongoDB |
| 无自动化测试 | 全仓库 | 阶段 0 已补解析/文件/日统计基线，导入与接口级测试仍缺 | 阶段 0 剩余 + 阶段 2/4 |

## 阶段 0 实测新增记录（MongoDB 4.4 + Node 24 环境）

| 问题 | 位置 | 说明 | 当前处理/建议 |
|---|---|---|---|
| 旧 mongodb 驱动（1.4.38）在 Node 24 下连接回调不触发 | `node_modules/mongodb/lib/mongodb/connection/base.js` | `_callHandler` 依赖 Node 0.10 的 `EventEmitter#listeners()[0].listener`，现代 Node 返回原函数导致握手 callback 永不执行，连接挂起 | 新增仓库级预加载脚本 `scripts/node24-mongo-compat.js` 在运行时修正，未修改第三方包；阶段 2 升级 Mongoose 后删除 |
| Express 4.8 / fresh 在 Node 24 下 `res._headers` 为 undefined | `node_modules/express/lib/request.js` + `fresh` | 任意 `res.send` 都会访问 `this.res._headers` 报错 | 同一个 `node24-mongo-compat.js` 包装 `fresh` 模块，缺失 headers 时按空对象处理；阶段 2 升级 Express 后删除 |
| `achieveGoal` 在 `goal.filter` 缺失时会使进程崩溃 | `node_modules/tracker/server/AchieveGoal.js` `JSON.parse(goal.filter)` | 通过 API 创建 goal 未传 `filter` 时，请求 `/achieveGoal` 抛 `SyntaxError: "undefined" is not valid JSON` 且未被捕获，服务进程退出 | 基线种子数据将 `filter` 写入为字符串 `"{}"`；代码修复留到阶段 2 |
| `/tasks`（不带 status）与 `/tasks?list=true` 返回 500 | `tracker/server/main.js` / `searchTask` | MongoDB 4.4 报 `the match filter must be an expression in an object`（Mongoose 3.8 旧查询构造问题）；`/tasks?status=doing|done` 正常 | 记录为阶段 2 升级 Mongoose 后复核项 |
| `/wakeAndSleep` 返回 500 `error happen` | `tracker/server/main.js` | 使用 `start`/`end` 参数时内部异常 | 记录为阶段 2 修复/测试项 |
| `/checkSyncStatus` 返回 500 | `tracker/sync/evernote` | `evernoteSync.checkSyncStatus is not a function` | 记录为阶段 2 处理（保留或移除 Evernote 同步） |
| 报告总览页 Radar 图报错 | `reports/Overview.js` + Chart.js 1.x | 无数据时 `Cannot read properties of undefined (reading 'labels')`，页面内容空白 | 阶段 3 重写图表时用现代图表库替换并补空态 |
| 仪表盘 `favicon.ico` 404 | `index.html` | 浏览器请求 favicon 不存在 | 阶段 1 放置 favicon |


## 阶段 2 已修复（Express 5 + Mongoose 8 升级）

| 问题 | 位置 | 处理方式 | 验证 |
|---|---|---|---|
| Node 24 下旧 mongodb 驱动 / Express 4.8 兼容性问题 | 原 `scripts/node24-mongo-compat.js` | 升级到 Express 5.3.0 + Mongoose 8.24.15 后移除该预加载 shim | API 快照全部通过；打包版（Node 26）同样通过 |
| `/tasks`（无 status）与 `/tasks?list=true` 500 | `packages/tracker/search/searchTask.js` + 兼容层 | Mongoose 8 不再接受 `aggregate({$match: null})`；兼容层将空 stage 归一化为 `{}`，并修复源码 `conditions || {}` | 接口返回 200 |
| `/wakeAndSleep` 500 | `packages/tracker/server/main.js` | 未传 `group` 时默认按 `type` 分组 | 接口返回 wake/sleep 200 |
| `/checkSyncStatus` 500 | `packages/tracker/sync/evernote.js` | Evernote 同步已停用，补充返回 `[]` 的桩实现；sync/backup 返回明确拒绝 | 接口返回 200 |
| `achieveGoal` 在 `goal.filter` 异常时进程崩溃 | `packages/tracker/server/AchieveGoal.js` | `parseGoalFilter` 安全解析对象/字符串/空值，异常降级为 `{}` | 接口不再崩溃 |
| 日志返回缺少 `task: null` 字段 | `packages/tracker/model/log.js` | 为 task 添加 `default: null`，与新/旧快照字段一致 | `logs-day` 严格快照通过 |
| 旧 mpromise `.on('reject')` / `.end()` 与 Mongoose 8 不兼容 | `search/*.js` | 改为标准 `.catch()` 并移除 `.end()` | 接口测试通过 |
| Mongoose 8 移除回调与 `Model.count/remove/update` | `packages/tracker/compat/mongoose8.js`（已删除） | 第二阶段先加兼容层过渡，随后将 models/search/server/importer 全部回调改写为 async/await，并删除兼容层文件与全部 require | `npm test` 13 pass + 1 skip；27 个 API 快照严格通过（无兼容层） |
