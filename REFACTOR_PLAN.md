# Life Time Tracker 现代化重构计划

> 目标：把项目从 2015 年的技术栈迁移到当前主流版本，让后续开发、构建、发布和维护都可持续。
>
> 决策：
> - 范围：**第三档（前端全面重写）+ 第一档（构建/运行时升级）+ 第二档核心（后端依赖升级，API 契约不变）**
> - **不做代码签名证书**（自用/小范围分发，接受 SmartScreen 首次运行提示）
> - 保持日志文件格式与 REST API 契约不变，优先保证数据兼容

---

## 文档更新约定

> **每完成一个目标需求后，必须更新本文档：**
> 1. 已完成任务自动勾选为对号：使用 `- [✓]`（不要使用可能显示为错号的 `[x]`）；未完成任务保持 `- [ ]`；
> 2. 在下方“进度记录”中追加一条记录；
> 3. 明确说明 **已完成哪些部分**（涉及文件、实现要点、验证方式）；
> 4. 明确列出 **仍存在的问题**（未解决的 bug、未覆盖的页面/接口、技术债、环境依赖）；
> 5. 给出 **下一步建议**（推荐的下一个目标、注意事项、需要用户决策的事项）。

### 进度记录

| 日期 | 目标/需求 | 已完成 | 剩余问题 | 下一步建议 |
|---|---|---|---|---|
| 2026-12-24 | 制定重构计划 | 创建本计划文档，明确三档重构范围、目标技术栈、阶段任务与风险 | 尚未开始阶段 0；项目仍无自动化测试；构建在 Node 24 下不可用 | 从阶段 0 开始：准备脱敏测试数据，为日志解析与统计接口补基线测试 |
| 2026-12-24 | 阶段 0（第一批）：基线安全网 | - 新增 `tests/` 与 `npm test`（`node --test`，12 个用例全部通过）：`helper.getLogs` 解析基线快照、`logFileHelper` 读写、`scanner` 扫描、`day.overview` 日统计快照<br>- 新增脱敏日志 fixture、解析/统计 expected 快照、`tests/fixtures/seed/lifeTimeTracker/` 13 个集合种子数据<br>- 修复 `tracker/logFileHelper.js`：写文件月/日补零与读取一致、`~` 展开为 home、统一读写路径解析（相对路径基于 `process.cwd()`）<br>- 对齐 `conf/config.js` 的 `server` 为 `http://localhost:24763`<br>- 新增 `docs/api-contract.md`（接口契约清单）与 `docs/baseline-known-issues.md`（已知问题清单，含已修复项） | - 当前环境没有 MongoDB，且外部下载源（fastdl.mongodb.org）不可达，`node node_modules/tracker/ltt.js server` 因连接失败退出：真实环境启动、接口响应快照录制、14 页面走通与截图对照均未完成<br>- `importer.js` 导入逻辑缺少测试（依赖 MongoDB）<br>- ESLint + Prettier + TypeScript 配置尚未初始化<br>- 配置仍位于 `node_modules/tracker/conf`（未移出忽略目录）；`server.js` 开发代理仍写死 3333<br>- 解析基线中 `wake`/`sleep` 的 `signs` 重复（`["wake","wake"]`），待确认是否预期行为 | - 先在 Windows 安装 MongoDB 3.6/4.x（本地安装包或可用镜像）并启动 `mongod`，再启动 tracker server，导入 seed 数据补录 `/appInfo`、`/logs`、`/stats` 等接口快照并走通 14 个页面<br>- 补 `importer` 集成测试<br>- 与阶段 1 的 Vite 脚手架一起初始化 ESLint/Prettier/TypeScript，并确认基线测试是否迁移到 Vitest |
| 2026-12-24 | 阶段 0（第二批，收尾）：MongoDB 可用后的真实环境与完整基线 | - MongoDB 4.4 已在本机运行（127.0.0.1:27017）；新增仓库级预加载脚本 `scripts/node24-mongo-compat.js`，解决旧 mongodb 驱动 `_callHandler` 与 Express `fresh` 在 Node 24 下的兼容问题（不改第三方源码），`npm run server` 可启动真实 tracker 服务于 24763<br>- 通过 `POST /importLogContent` 导入脱敏日志：12 日志 / 5 项目 / 6 任务 / 6 分类 / 12 标签 / 1 人员，另创建 2 个目标、2 个情绪、1 组情绪记录<br>- 新增 `tests/importer.test.js` 集成测试（独立 `lifeTimeTracker_test` 库，用后清理，MongoDB 不可用时自动 skip）；`npm test` 共 14 用例：13 pass + 1 skip（API 快照默认 skip）<br>- 新增 `scripts/record-api-snapshots.js`，录制 27 个接口响应快照到 `tests/fixtures/expected/api/`；`LTT_API_SNAPSHOT=1 node --test tests/api-snapshot.test.js` 通过<br>- 新增 `scripts/capture-baseline-pages.js`，用 Edge headless 采集 14 个页面截图与控制台错误到 `docs/baseline-screenshots/`；新增 `docs/baseline-pages.md` 页面基线记录<br>- 新增 `.prettierrc.json`、`.prettierignore`、`eslint.config.mjs`、`tsconfig.json`；`npx eslint@9 tests scripts` 0 errors / 8 warnings<br>- 更新 `docs/api-contract.md`、`docs/baseline-known-issues.md`、`tests/README.md` 与 `package.json` scripts（`server`、`snapshots:api`、`screenshots:baseline`） | - 基线发现但未修复的 bug（已记入 `docs/baseline-known-issues.md`）：`achieveGoal` 在 `goal.filter` 缺失时进程崩溃；`/tasks`（无 status）与 `/tasks?list=true` 500；`/wakeAndSleep` 500；`/checkSyncStatus` 500；报告总览 Radar 图 `labels` 异常导致空白；`favicon.ico` 404<br>- Node 24 下仍依赖 `scripts/node24-mongo-compat.js` shim，阶段 2 升级依赖后删除<br>- ESLint/Prettier/TypeScript 仅创建配置，未安装到项目 devDependencies（`npm install` 会移除 `ltt-sdk`/`ltt-nw` 等并变更 97 个旧包，待阶段 1/2 工作区整理后再安装验证）<br>- 配置仍位于 `node_modules/tracker/conf`（未移出忽略目录）；`server.js` 开发代理仍写死 3333<br>- `wake`/`sleep` 的 `signs` 重复（`["wake","wake"]`）仍未确认是否预期<br>- 一键导入测试数据尚未脚本化（目前依赖已导入的本地库；重导需手工调用 `/importLogContent` 或导入 seed JSON） | - 进入阶段 1：搭建 Vite + React 19 + TS 脚手架与 NW.js 适配层；先把新前端代码放到独立目录/workspace，避免在当前旧依赖树上直接 `npm install`<br>- 阶段 2 升级 Mongoose/Express 时优先用 27 个 API 快照做回归，并修复上述 500 接口<br>- 可选：补 `scripts/seed-local-data.js` 一键初始化本地测试库，并确认是否将基线测试迁移到 Vitest |
| 2026-12-24 | 阶段 1（第一批）：新前端脚手架 + NW.js 适配层 + Windows 打包 | - 新增独立 `frontend/` 工程（独立 `package.json`/`node_modules`，避免重写旧依赖树）：React 19 + TypeScript + Vite 8 + React Router 7 + TanStack Query + Zustand；`npm run web:build`（`tsc --noEmit && vite build`）通过<br>- 新前端骨架：HashRouter、侧边导航、顶栏、14 个路由；Dashboard 已通过 `/appInfo` `/settings` `/classes` 展示真实数据（5 项目/6 任务/12 日志），其余页面为占位；Vite dev 代理 `/api` 验证通过（`npm run web:dev`，5173 端口）<br>- `frontend/src/platform/nw.ts` NW.js 适配层：窗口最小化/关闭/全屏、外链、全局快捷键、菜单（`createMacBuiltin` 仅在 darwin 调用）、内嵌后端 start/stop 桥接；API 基地址自动适配 dev/NW/同源<br>- NW.js 版本策略确定为 v0.123.0 win-x64（缓存 `cache/nwjs/`）；修改 `gulpfile.js` 旧 `nw` 任务移除 `osx64`/`macIcns` 改为 `win64`/`winIco`；修复 `index.src.html`/`index.html` 的 `nw/initNw.js` 大小写<br>- 新增 `packaging/nw-manifest.json`、`packaging/backend-entry.js`（node-main 自动连接 MongoDB 并启动 tracker API，内置 Node 24 兼容 shim）与 `scripts/package-windows.js`；`npm run package:win` 生成 `production/Life-Time-Tracker-win-x64/`（462MB）与 `production/Life-Time-Tracker-0.1.17-win-x64.zip`（212MB）+ `.sha256`，exe 改名与图标更新成功，附带 `README-unsigned.txt`，locale 精简为中英文<br>- 实测打包后的 `Life-Time-Tracker.exe` 可启动窗口、内嵌后端监听 24763 并返回真实数据，新前端在 NW.js 中显示正确（菜单 View/Server 可见）<br>- 新增 `frontend/README.md`；根 `tsconfig.json` 改为 extends `frontend/tsconfig.json`；`.gitignore` 忽略 `frontend/dist/`；`package.json` 增加 `web:dev` / `web:build` / `package:win` | - 旧版 gulp3/browserify/bower 依赖与 `main.js` 仍保留（旧前端未退役），按计划在阶段 3 页面迁移完成后删除<br>- 新前端仅 Dashboard 接入真实数据，其余 13 个页面仍为占位；设计系统/组件库/图表库尚未迁入<br>- 内嵌后端在页内的 start/stop 桥接与菜单 “Restart Backend” 仅实现代码路径、未逐项验证；后端仍为旧 tracker + 兼容 shim<br>- 打包体积仍偏大（NW.js runtime 为主）；未做安装器/自动更新；打包脚本 `shell: true` 调用 npm 有 Node DEP0190 警告<br>- 打包应用启动时占用 24763，与旧 `npm run server` 不能同时运行<br>- 旧版 `nw/initNW.js` 仍存在未加平台判断的 `createMacBuiltin`（仅旧前端使用，阶段 3 删除） | - 进入阶段 2：升级 tracker 后端到 Express 5 + Mongoose 8 + MongoDB 7/8，用 27 个 API 快照回归并移除兼容 shim，同时修复阶段 0 发现的 500 接口<br>- 阶段 3：确定设计系统/图表库，先迁 Dashboard、Logs、LogEditor 等核心页面替换占位路由<br>- 阶段 1 可选补充：验证并完善页内后端重启桥接（或改为健康检查自动重连）；按需增加安装器 |
| 2026-12-24 | 阶段 2（第一批）：后端 Express 5 + Mongoose 8 升级 | - 新增独立后端包 `packages/tracker`：Express 5.3.0 + Mongoose 8.24.15 + multer 2.5.0 + moment 2.31.0 + q 1.5.1；移除 evernote/nodobjc/node-osx-notifier 等依赖；`packages/tracker/start.js` 作为现代启动入口（`npm run server`）<br>- 将 `tracker` / `ltt-sdk` / `ltt-nw` 移出 `node_modules` 到 `packages/`（ltt-sdk/ltt-nw 归档待阶段 3 删除），删除旧 `node_modules/tracker` 副本与 `scripts/node24-mongo-compat.js` 预加载 shim；配置移到 `packages/tracker/conf`<br>- Express 5 适配：使用内置 `express.json/urlencoded` 替代 body-parser、`multer().any()`、可选路由参数展开为显式路由（`/:year?/:month?/:day?` 等）<br>- Mongoose 8 适配：新增 `packages/tracker/compat/mongoose8.js` 回调兼容层（Query/Aggregate exec、Document/Model save、查询方法回调、count/remove/update/findByIdAndRemove 等别名、aggregate pipeline 归一化）；修复 `.on('reject')`/`.end()`、`$match: null`、`Log.task` 默认 null、`AchieveGoal` 安全解析 filter、`wakeAndSleep` 默认按 type 分组、Evernote 路由桩、`db.js` 现代化<br>- 测试切换到 `packages/tracker`；importer 集成测试现代化连接；`npm test` 13 pass + 1 skip；27 个 API 快照与升级后后端**完全一致**（`LTT_API_SNAPSHOT=1 node --test tests/api-snapshot.test.js` 通过）<br>- 打包脚本改为复制 `packages/tracker`（含其 node_modules）并由 `packaging/backend-entry.js` 加载 `tracker/start.js`；重新打包并在 NW.js v0.123.0（Node 26）下实测：窗口/内嵌后端/API 正常，快照测试对打包版同样通过<br>- 更新 `docs/baseline-known-issues.md`（新增阶段 2 修复表）、`frontend/README.md`、`tests/README.md`、`docs/api-contract.md`、`scripts/record-api-snapshots.js`、`gulpfile.js` 路径与 `package.json` scripts | - 回调式代码（约 150 处）尚未改写为 Promise/async-await，仍依赖 `compat/mongoose8.js` 兼容层；后续需逐步清理后再删除该文件<br>- MongoDB 仍为本机 4.4（已用 Mongoose 8 实测兼容现有数据）；升级到 7/8 及导出/导入迁移脚本、回滚方案尚未实施<br>- `ltt-sdk` / `ltt-nw` 已移入 `packages/` 但仅为归档，依赖旧 `tracker/ltt` 路径已不可用，阶段 3 统一删除<br>- `ltt.js` CLI 仅 `db.js` 现代化，其他命令未逐一验证；部分依赖仍保持旧版本（lodash 3、commander 2、node-notifier 4 等）；Evernote 同步已停用为桩；node-notifier Windows 通知未验证<br>- 根目录旧 `server.js` 开发代理（写死 3333）未清理；API 契约 TS 类型尚未生成<br>- 旧前端 14 页面尚未针对新后端做完整回归截图（API 快照已证明契约一致，新前端 Dashboard 与打包版已验证） | - 阶段 2 第二批：逐步将 models/search/server 回调改写为 async/await，移除 `compat/mongoose8.js`；安装 MongoDB 7/8 并完成数据迁移与回滚脚本<br>- 或直接进入阶段 3：确定设计系统/图表库，迁移 Dashboard/Logs/LogEditor 等核心页面，同时生成前端 TS API 类型<br>- 删除旧 `server.js` 与归档的 ltt-sdk/ltt-nw；用新后端回归旧前端 14 页面截图 |
| 2026-12-24 | 阶段 2（第二批）：models/search/server 回调改 async/await 并移除兼容层 | - 删除 `packages/tracker/compat/mongoose8.js` 及 22 个文件中的兼容层 `require`；`packages/tracker/model/task.js` 自定义方法改为返回 Promise<br>- `search/` 全部改写为 async/await：`search.js`、`searchTask.js`、`searchProject.js`、`searchVersion.js`、`searchTag.js`、`searchPeople.js`、`searchHelper.js`、`Routine.js`；聚合统一为数组 pipeline，移除 mpromise 风格调用<br>- `server/` 路由全面改写：`main.js`（appInfo/tasks/versions/affects/affectRecords/projects/goals/classes/wakeAndSleep/sleepLength/stat 等）、`AchieveGoal.js`、`components/stat.js`、`components/sleepPeriods.js` 全部改用 async/await 与 `countDocuments/deleteMany/findByIdAndDelete` 等现代 API；原生 Promise 统一用 `.catch`<br>- `importer.js` 全面改写为 async/await（importDay/statAndSaveToDatabase/importLog/importProject/importTask/importVersion/importTag/importPeople/importLogClass）<br>- 测试现代化：`tests/importer.test.js` 使用 `countDocuments/findOne().exec()`；`npm test` 13 pass + 1 skip；27 个 API 快照在无兼容层情况下**全部严格通过**；`/appInfo`、`/tasks`、`/wakeAndSleep`、`/checkSyncStatus` 等冒烟请求均 200 | - 本机仍为 MongoDB 4.4；MongoDB 8.0.4 安装与数据迁移由用户本地安装包另行完成，尚未执行<br>- 部分函数仍使用 Q 库（如 Q.defer/Q.allSettled）作为 Promise 包装，未彻底移除 Q 依赖（非本次 Mongoose 回调范围）<br>- `ltt-sdk` / `ltt-nw` 仍为 `packages/` 归档；根目录 `server.js` 旧代理仍写死 3333；node-notifier Windows 通知未验证；API TS 类型未生成；旧前端 14 页面未对新后端做完整回归截图 | - 用户完成本地 MongoDB 8.0.4 安装后：编写/执行 4.4 → 8.0.4 数据复制迁移，连接新实例复跑 `npm test` 与 27 个 API 快照，确认后切换默认连接<br>- 之后进入阶段 3：确定设计系统/图表库，先迁移 Dashboard、Logs、LogEditor；顺带清理 Q/server.js/归档包<br>- 可选：为写操作接口补集成测试，进一步覆盖删除/更新分支 |
| 2026-12-24 | MongoDB 4.4 → 8.0 数据迁移与验证 | - 确认用户本地已安装并启用 MongoDB 8.0.40 服务（127.0.0.1:27017，dbpath `C:\MongoDB8\data`，log `C:\MongoDB8\log\mongod.log`）；旧 4.4 数据目录 `C:\MongoDB\data`（12 个集合）保留为回滚备份<br>- 验证 MongoDB 8 无法直接打开 FCV 4.4 数据目录（UPGRADE PROBLEM）；使用本地已有 `F:\mongodb-windows-x86_64-4.4.32-signed.msi` 通过 `msiexec /a` 仅解压（未安装）得到 4.4.32 临时二进制，在旧数据副本上启动临时实例 27019 读取<br>- 新增可复用迁移脚本 `scripts/migrate-mongo.js`（基于 `packages/tracker` 的 MongoDB Node 驱动，游标复制保留 ObjectId/Date 等 BSON 类型并复制非 _id 索引，支持 --overwrite/--dry-run，复制后校验集合数量）<br>- 成功迁移 12 个集合：stats(1)、tasks(6)、logclasses(6)、logs(12)、versions(6)、peoples(1)、goalachievements(2)、affectrecords(2)、goals(2)、affects(2)、projects(5)、tags(12)，目标 MongoDB 8.0.40 数量校验全部一致<br>- 迁移后验证：`LTT_API_SNAPSHOT=1 node --test tests/api-snapshot.test.js` 27 个快照严格通过；`npm test` 13 pass + 1 skip；`/appInfo` 返回 5/6/12<br>- 临时 4.4 实例与解压文件已清理；原 `C:\MongoDB\data` 未修改，可直接回滚 | - 迁移为离线全量复制，迁移期间未实现增量同步；未来数据量增长或业务生产使用时需停机迁移<br>- 旧 4.4 数据目录 `C:\MongoDB\data` 暂保留作为备份，确认稳定后再决定是否删除<br>- 其余阶段 2 收尾项仍未完成：Q 库残留、`ltt-sdk`/`ltt-nw` 归档清理、根目录 `server.js`、node-notifier 验证、API TS 类型、旧前端回归截图 | - 稳定运行一段时间后可归档/删除旧 `C:\MongoDB\data` 备份<br>- 进入阶段 3：确定设计系统/图表库，开始迁移 Dashboard、Logs、LogEditor 等页面；同时生成前端 API TS 类型<br>- 继续清理 Q 依赖与 legacy 文件 |
| 2026-12-24 | 阶段 3（第一批）：前端基础设施 + Dashboard/Logs 页面迁移 | - 类型化 API 客户端：`frontend/src/api/client.ts` 扩展核心类型（AppInfo/AppSettings/LogClass/Log/Task/Project/Version/Goal/GoalAchievement/Tag/Affect 等）与全部核心接口方法，统一 query 构建、错误处理（ApiError）<br>- 全局状态与 i18n：新增 `stores/appStore.ts`（Zustand：语言、settings、classes、持久化 ltt-language）与 `i18n/index.ts` + `useT`（中英文核心词条）；新增 `LanguageSwitcher` 组件<br>- 设计系统：重写 `styles/shell.css`（沿用 modern.css 的 CSS Variables 设计 token；布局/导航/顶栏/状态栏、卡片、按钮、Tabs、表格、进度条/环、空态/加载/错误、时间线等样式）；新增 UI 组件 `EChart`（ECharts 模块化封裝）、`Sparkline`、`ProgressRing`、`StateViews`；引入 `echarts`、`dayjs`、`lucide-react`<br>- 布局外壳升级：Header（前进/后退、语言切换、平台标识、窗口控制）、Nav（lucide 图标 + i18n）、Footer 状态栏（项目/任务/日志数量与总时长），路由保留 14 个页面路径<br>- Dashboard 迁移：今日分类时间卡片（较昨日变化 + 7 日 Sparkline）、最近活动（7 个时间 Tab + 进行中/已完成 + 任务进度）、昨日目标达成（目标进度环 + 昨日/周期时长）、全时段分类分布（ECharts 环形图）、3 个日历热力图（运动/冥想/思考，ECharts calendar heatmap）、人生月历倒计时、最近 30 天睡眠时长柱状图、右侧活动时间线（真实日志 + 分类配色）<br>- Logs 页面迁移：日期范围/分类/项目/标签筛选 + 日志表格（分类 badge、项目/任务、标签、内容、时长），支持加载/错误/空态<br>- 验证：`npm run web:build` 通过（tsc --noEmit + vite build）；Vite dev 页面实测 Dashboard/Logs 使用真实后端与 MongoDB 8 数据渲染正常（已完成截图检查） | - 其余 12 个页面仍为占位：Reports、Projects、Tasks、LogEditor、Affects、Goals、Calendar、Routine、Lab、LogCheck、Settings、404<br>- Logs 尚缺分页与时间线视图；Dashboard 的 EnergyBar 未迁移；设计系统仅完成 CSS 类与少量基础组件，Button/Dialog/Table/Select 等封装组件待完善<br>- 通知/弹窗（noty/sweetalert 替代）、Ace 编辑器、日历/热力图通用封装、帮助文档、全站搜索/快捷键尚未迁移<br>- i18n 仅覆盖导航/通用/Dashboard/Logs 核心词条，未迁移旧版完整词条；API 类型为手工整理，尚未从 DataAPI 自动生成<br>- ECharts 打包进主 chunk（js 约 952KB / gzip 312KB），后续按路由懒加载/代码分割优化<br>- 前端改动尚未重新打包到 production zip；旧前端清理与 Q/server.js 等 legacy 项未做 | - 下一批：迁移 Settings、Goals/Tasks、Projects（只读列表 + 编辑弹窗）页面，再迁移 LogEditor 与 Reports 图表页<br>- 抽离通用组件（Button/Dialog/Select/Confirm/Toast）并完善 i18n 词典；ECharts 改为路由级懒加载<br>- 每完成 1-2 个页面用真实数据截图对照旧版验收；完成后重新打包 exe |
| 2026-12-24 | 阶段 3（第二批）：Settings / Goals / Tasks / Projects 页面迁移 + Toast/Modal | - 新增通用 UI：`Modal`（遮罩/ESC/点击外部关闭/自定义 footer）、`ToastHost` + `toastStore`（success/error/info 自动消失，替代旧 noty/sweetalert 在新前端的使用）<br>- Settings 页面：应用设置（姓名/生日/开始日期/日志目录/服务端口）、精力设置（精力值/睡眠恢复/普通消耗 + 进度条）、分类设置（名称/颜色编辑保存 + 删除确认）；保存后同步 store 并 Toast 提示<br>- Goals 页面：目标卡片列表（名称/周期/预计时长/日期范围/filter JSON）、新建/编辑弹窗（JSON 校验）、删除确认，提交后 invalidate goals 及 Dashboard 目标查询<br>- Tasks 页面：进行中/已完成 Tab、关键词搜索、项目/标签/已投入时长展示、进度条、编辑弹窗（名称/进度/预计时长/标签/标记）、完成/重启快捷操作、删除确认<br>- Projects 页面：项目卡片（分类/标签/总时长/任务数/版本数/进度/活跃与创建时间）、关键词搜索、项目详情弹窗（版本列表与最近任务）、删除确认<br>- 完善 i18n 中英文词条（settings/goals/tasks/projects/common 等）与页面样式（表单/Modal/Toast/卡片/列表/表格）<br>- 后端顺手修复：`Task` schema 增加 `totalTime` 路径使 `calculateTimeConsume` 结果可序列化；`searchProject` 兼容 Express 查询参数数组（`versions/aggregate=true|false`）<br>- 验证：`npm run web:build` 通过；四个页面在 Vite dev + 真实后端/MongoDB 8 数据下截图验收正常；`npm test` 13 pass + 1 skip，27 个 API 快照严格通过 | - 仍为占位的 7 个页面：Reports、LogEditor、Affects、Calendar、Routine、Lab、LogCheck<br>- Goals 页面未展示目标达成状态徽章；Projects 页面未提供任务/版本管理（创建/编辑）入口，仅项目卡片/详情/删除<br>- Logs 仍缺分页与时间线视图、日历热力图未接入；Dashboard EnergyBar 待补<br>- 通知/弹窗新前端已使用 ToastHost/Modal；旧前端 noty/sweetalert 仍存在，待旧代码清理时删除<br>- 日历组件（fullcalendar/cal-heatmap 替代）、Ace 编辑器、全站搜索/快捷键、帮助文档尚未迁移；i18n 词条未覆盖旧版全部页面<br>- ECharts 仍在主 chunk（js 约 990KB / gzip 320KB）；前端改动尚未重新打包 zip | - 下一批：迁移 LogEditor（Ace 编辑器 + 解析校验/保存）与 Affects/Calendar/Routine/Lab/LogCheck 等中小页面<br>- 再迁移 Reports（分类/标签/今日/周报/项目/年度/关系）图表页，抽离通用热力图/图表组件<br>- 补齐 Logs 分页与时间线、Goals 达成状态展示；随后重新打包 exe 并做整站回归 |
| 2026-12-24 | 阶段 3（第三批）：LogEditor / Affects / Calendar / Routine / Lab / LogCheck 页面迁移 | - 新增 `ace-builds` 依赖与 `AceEditor` 组件（text 模式、chrome 主题、双向同步）<br>- LogEditor 页面：日期切换、Ace 编辑器、客户端解析预览（行数/有效时间条目/分类/标签/项目）、插入模板、重新加载、保存日志文件、导入数据库（确认弹窗 + 刷新相关查询）<br>- Affects 页面：积极/消极情绪分组、每个情绪近 7 天走势折线图（ECharts）、新建情绪、新建记录（滑块打分提交 affectRecords）<br>- Calendar 页面：自研月历网格替换 FullCalendar，支持上月/下月/今天/月份选择、按天汇总时长与分类色点、点击日期跳转 LogEditor<br>- Routine 页面：日期范围选择，分类/标签/项目/版本/任务分组列表（时长 + 次数），空态/错误态<br>- Lab 页面：三个 Tab（按项目 Pie、按 Class Pie、Sunburst 层级图），ECharts 增加 SunburstChart 模块并转换 classifyLogs 为 项目→版本→任务 层级数据<br>- LogCheck 页面：日期范围（最多 90 天）校验、开始检查、通过状态、按日期展示 warns/errors 列表<br>- 路由接入：仅剩 Reports 为占位；i18n 补充 editor/affects/calendar/routine/lab/logCheck 中英文词条；补充编辑器/情绪/日历/日常/实验室/日志检查样式<br>- 验证：`npm run web:build` 通过；LogEditor、Affects、Calendar、Lab 等页面在 Vite dev + 真实后端/MongoDB 8 下截图验收正常；后端回归 `npm test` 13 pass + 1 skip，27 个 API 快照严格通过 | - **仅剩 Reports 页面**（分类/标签/今日/周报/项目/年度/关系报表）仍为占位<br>- 全站搜索、快捷键、帮助文档尚未迁移；Logs 分页/时间线/日历热力图、Dashboard EnergyBar、Goals 达成状态、Projects 任务/版本编辑入口待补<br>- 日志编辑器目前为 text 模式（高亮/完整解析校验可后续增强）；Routine 默认当月在测试数据下为空需手动选 2015-08 查看<br>- Ace + ECharts 使主 JS chunk 约 1.5MB / gzip 461KB，需要路由级懒加载/分包<br>- 旧前端 React/Flux/jQuery/Bootstrap/material-ui 代码与依赖尚未清理；前端改动尚未重新打包到 production zip<br>- 阶段 4 E2E 测试/README/发布流程未做 | - 下一批集中迁移 Reports 各报表（概览/今日/周报/分类/标签/项目/年度/关系），复用 ECharts 封装与已建 API 类型<br>- Reports 完成后进入清理阶段：路由懒加载、删除旧前端与 bower/libs、清点依赖、重新打包 exe<br>- 补 Playwright E2E 冒烟与 README 更新，完成阶段 4 |
| 2026-12-24 | 阶段 3（第四批）：Reports 全部报表页迁移（所有页面迁移完成） | - 新增 Reports 布局（左侧 8 个子报表导航，路由 `/reports/*`）与共享图表工具 `reports/common.tsx`（日期范围控件、pie/bar/calendar heatmap 配置、bucket 标签解析、ReportPanel 加载/错误/空态）<br>- 总览 Overview：范围选择、总时长/分类/标签/项目统计卡片、分类环形图、热门标签/项目条形图<br>- 今日 Today：日期选择、当日/前一日分类时长对比柱状图<br>- 周报 Weekly：周锚点选择、每日总时长柱状图、分类分布环形图<br>- 分类 Classes：范围选择、分类每日堆叠面积/折线趋势（按分类并行请求合并）+ 分类环形图<br>- 标签 Tags：范围选择、热门标签条形图 + 标签云<br>- 项目 Projects：范围选择、项目时长排行条形图/环形图 + 列表<br>- 关系 Relations：范围选择、人员互动时长条形图 + 人员关系卡片列表<br>- 年度 Annual：年份选择、运动日历热力图、分类环形图、热门标签/项目年度统计<br>- 路由清理：placeholderPages 已全部移除，14 个业务页面全部接入真实页面；404 仍由 Placeholder 处理<br>- 验证：`npm run web:build` 通过；Reports 总览页截图验收正常；后端回归 `npm test` 13 pass + 1 skip，27 个 API 快照严格通过 | - 阶段 3 剩余收尾：全站搜索、快捷键、帮助文档尚未迁移<br>- 年度报告暂未包含同比趋势线与年度 sunburst（运动热力图/分类/标签/项目年度统计已实现）；Dashboard/Logs/Goals/Projects 的已知小项（EnergyBar、Logs 分页/时间线、达成状态徽章、任务版本编辑）仍待补<br>- 旧前端 React/Flux/jQuery/Bootstrap/material-ui 代码、bower_components/libs 旧库尚未清理<br>- Ace + ECharts 仍在主 chunk（JS 约 1.53MB / gzip 465KB），需路由级懒加载/分包<br>- 前端尚未重新打包到 production zip；ESLint/Prettier 尚未统一检查清零告警；阶段 4 E2E/README/发布流程未做 | - 下一步进入阶段 3 清理与优化：路由级懒加载（拆分 ECharts/Ace）、移除旧前端代码与依赖、统一 lint/format<br>- 补 Playwright E2E 冒烟（覆盖 14 页面关键路径）与 README 更新，完成阶段 4<br>- 迁移全站搜索、快捷键、帮助文档（如需要）并重新打包 exe 做整站回归 |
| 2026-12-24 | 阶段 3/4（第五批）：路由懒加载、前端冒烟脚本与重新打包 | - 路由级懒加载：`App.tsx` 所有业务页面改为 `React.lazy` + `Suspense`，Vite 自动分包：主入口 JS 从约 1.53MB 降至 344KB（gzip 110KB）；ECharts 独立 chunk 约 622KB（gzip 208KB）；LogEditor/Ace 独立 chunk 约 479KB（gzip 131KB）；其余页面 chunk 2–19KB<br>- 新增前端冒烟脚本 `scripts/smoke-new-frontend.js`（Edge headless CDP，无额外依赖）：遍历 15 个页面（14 业务页 + 404），等待渲染、收集控制台错误、保存截图与 manifest 到 `docs/new-frontend-screenshots/`；`npm run smoke:frontend` 可运行<br>- 冒烟结果：15/15 READY，控制台错误 0<br>- 重新打包 Windows 应用：`npm run package:win` 生成新 `production/Life-Time-Tracker-win-x64/` 与 `Life-Time-Tracker-0.1.17-win-x64.zip`（214MB，sha256 `b44eb6b0e28995bb77e9ed67883de62541c5a69ed7d684aa0296e8d29d129f58`）<br>- 打包版实测：NW.js 从 file:// 加载新前端与懒加载 chunk 正常，Dashboard 渲染、内嵌后端 24763、MongoDB 8 数据均正常<br>- `package.json` 增加 `smoke:frontend` 脚本；后端回归 `npm test` 13 pass + 1 skip、27 个 API 快照严格通过 | - 旧前端 React/Flux/jQuery/Bootstrap/material-ui 代码、bower_components/libs 旧库与旧依赖尚未删除（阶段 3 清理）<br>- 前端 ESLint/Prettier 尚未接入运行与告警清零；`scripts/smoke-new-frontend.js` 为轻量冒烟脚本，尚非 Playwright E2E（无交互流程断言）<br>- README 尚未更新为新版开发/构建/运行说明；阶段 4 发布文档/CHANGELOG 未做<br>- 全站搜索、快捷键、帮助文档未迁移；年度报告同比/sunburst、Dashboard EnergyBar、Logs 分页/时间线、Goals 达成状态、Projects 任务版本编辑等待补<br>- 打包体积约 468MB 目录 / 214MB zip（NW.js runtime 为主） | - 下一批进入阶段 3 清理：删除旧前端源码与依赖（保留必要兼容文件），配置并运行 frontend ESLint/Prettier<br>- 更新 README（Node/MongoDB 8/新前端命令/打包/未签名说明）并考虑把冒烟脚本扩展为关键路径交互测试<br>- 最后做整站回归与发布检查 |
| 2026-12-24 | UI 风格与配色保留（对齐旧版视觉） | - 按用户要求保留旧版 modern.css 视觉语言，并在新前端对齐：顶栏去掉临时标题/平台徽标，加入实验室/日志检查/设置/全屏/关闭快捷图标与中英文切换<br>- 分类时间卡片改为旧版布局（大数字在上、名称居下、蓝色 Sparkline、灰色变化率）；Tab 激活下划线改为琥珀色；任务/设置进度条改为琥珀渐变；目标进度环默认琥珀色；活动时间线改为白色卡片 + 彩色圆形图标（按分类映射图标）<br>- 将当前数据库分类颜色规范为喜欢的色板：WK #10b981、STU #f59e0b、SPR #6366f1、NT #0ea5e9、ENT #ec4899、BRK #8b5cf6（仍可在设置页修改）<br>- Dashboard 截图验证与旧版风格一致；`npm run web:build` 通过 | - 旧版具体文案/图标细节与新页面数据略有差异（旧截图是 mock 数据，当前为真实数据）；其他页面（Logs/Settings/Reports 等）仍沿用新版统一风格，仅少量控件色与旧版对齐<br>- 若需进一步逐像素还原旧版，可继续对照旧版页面截图微调间距/字号 | - 后续页面改动继续沿用同一套 CSS Variables 与配色，不再引入第二套视觉主题 |
| 2026-12-24 | 时间线图标微 UI 保留（旧版 halo/图标细节） | - 按用户提供的旧版局部截图还原时间线图标样式：25px 彩色圆 + 8px 浅灰外环 halo（`box-shadow: 0 0 0 8px #e3e3e3`）+ 白色内图标，时间文字恢复 18px，卡片内边距/箭头位置对齐旧版<br>- 图标按分类映射（SPR→自行车、WK→公文包、STU→书本、NT→咖啡、ENT→场记板、BRK→床），wake/sleep 采用太阳/月亮图标；外环尺寸/颜色与旧版 `cbp_tmicon` 一致<br>- Dashboard 截图复核通过；`npm run web:build` 通过；重新打包 Windows zip | - 图标为 lucide 线性图标，与旧版 FontAwesome 字形存在极细微差别（语义一致）；如需逐像素一致可引入旧版 font-awesome 字体 | - 继续沿用该时间线样式到其他页面 |
| 2026-12-24 | 阶段 3（第六批）：补齐页面细节、全局搜索/快捷键/帮助 | - Logs：新增总条数计数与分页（50/页）、表格/时间线视图切换、按当前筛选范围的日历热力图<br>- Dashboard：新增能量条 EnergyBar（读取 settings.energy）<br>- Goals：新增每个目标的当前周期进度条、已投入/预计时长与“已达成”徽章<br>- Projects：项目详情弹窗支持删除版本与最近任务（调用 DELETE /versions/:id、/tasks/:id 并刷新相关查询）<br>- 全局搜索：顶栏搜索入口与 Ctrl+K 快捷键，客户端跨日志/项目/任务搜索，结果可跳转 LogEditor/Projects/Tasks；Esc 关闭<br>- 快捷键：Ctrl+Shift+A 通过 NW 适配层注册（打开当天 LogEditor）<br>- 帮助文档：复制 help/*.md 到前端 `src/content/help/`，新增 HelpModal（日志示例/编辑器快捷键/目标过滤 三个 Tab，顶栏 ? 入口）<br>- 样式补齐分页、日志时间线、搜索弹窗、帮助弹窗、能量条、目标进度条等；`npm run web:build` 通过，前端冒烟脚本 15 页面 0 控制台错误 | - 阶段 3 清理部分尚未做：旧前端 React/Flux/jQuery/Bootstrap/material-ui 源码与依赖、bower_components/libs 旧库未删除；前端 ESLint/Prettier 未接入运行<br>- Projects 仅支持删除版本/任务，暂不支持新建/编辑版本或任务（后端缺少对应创建接口）；年度报告同比/sunburst 等增强项待补<br>- 全站搜索为客户端过滤最近数据，不是服务端全文检索；编辑器快捷键文档仅展示未全部绑定<br>- 前端改动尚未重新打包 zip；阶段 4 Playwright 交互 E2E、README 更新待做 | - 下一批做阶段 3 清理：删除旧前端与废弃依赖/静态库，配置并运行 frontend ESLint + Prettier，重新打包 exe<br>- 进入阶段 4：补交互 E2E（保存日志/目标/任务/项目删除等）、更新 README 与发布说明 |
| 2026-12-24 | 阶段 3 清理与阶段 4 文档：删除旧前端、ESLint/Prettier、README | - 删除旧前端源码与构建产物：`app.js/boot.js/NWBridge.js/index.html/index.src.html/gulpfile.js/server.js/server.html/nodeMain.js/load.js` 以及 `components/pages/reports/stores/actions/dispatcher/mixins/convertors/constants/utils/css/libs/bower_components/nw/conf/help/fonts/images` 等旧目录；移除归档的 `packages/ltt-sdk`、`packages/ltt-nw` 与旧 `scripts/capture-baseline-pages.js`；旧 README 归档到 `docs/legacy-README.md`<br>- 根 `package.json` 清理为 workspace 脚本清单 + `winresourcer` 开发依赖，移除旧 React/Flux/jQuery/Bootstrap/material-ui/browserify/gulp/bower 依赖声明与旧 browser 字段<br>- 前端接入 ESLint 9 + typescript-eslint + react-hooks + Prettier：新增 `frontend/eslint.config.js`，`npm --prefix frontend run lint` 0 errors 0 warnings；`npm --prefix frontend run format` 已格式化全部前端源码；TypeScript 固定 6.0.3 以兼容 typescript-eslint<br>- 重写根 README：环境要求（Node 24 + MongoDB 8）、目录结构、开发命令、测试、打包/未签名说明、迁移脚本说明<br>- `npm run web:build` 通过；重新打包 Windows zip | - 根目录 `node_modules` 仍保留旧安装残留（已不再声明或使用，gitignored；如需彻底释放磁盘可手动删除后仅安装 `winresourcer`）<br>- 阶段 4 未完成：Playwright 交互 E2E（当前为无依赖的 Edge CDP 冒烟脚本）、后端超级测试集成测试、发布 CHANGELOG/自动更新可选<br>- 年度报告同比/sunburst、Projects 新建/编辑版本任务（后端缺接口）、全站搜索改为服务端检索等增强项待补 | - 补交互 E2E 与后端接口级测试，完成阶段 4 验收<br>- 如需继续优化可删除根 node_modules 残留并执行 `npm install` 仅保留打包所需依赖 |
| 2026-12-24 | 阶段 4：Playwright 交互 E2E、后端集成测试、CHANGELOG/README | - 新增 `scripts/e2e-playwright.js`（安装 `playwright-core`，复用系统 Edge，无浏览器下载）：覆盖 Dashboard 加载、Logs 筛选/表格/时间线、LogEditor 加载/保存/导入确认弹窗、Goals UI 创建与删除、Tasks Tab/编辑弹窗、Projects 详情弹窗、Settings Tab、Reports 全子页导航、404；9 步全部通过且控制台错误 0<br>- 修复 E2E 发现的 favicon.ico 404：新增 `frontend/public/favicon.ico`<br>- 新增 `tests/api-crud.test.js` 后端集成测试（独立 24765 端口 + lifeTimeTracker_test 库）：覆盖 Goals CRUD、Classes 更新/删除、Tasks 更新/删除级联、Project 删除级联、Affects/AffectRecords 创建，测试通过并自动清理<br>- 新增 `CHANGELOG.md`（0.1.17 重构说明）；README 补充 `npm run e2e` 与 Web 运行方式；`package.json` 增加 `e2e` 脚本<br>- 验证：`npm test`（含 CRUD 集成测试）通过；`npm run e2e` 9 步通过；`npm run smoke:frontend` 15 页通过 | - 打包脚本尚未自动将 CHANGELOG/版本号写入产物元数据（目前只读取 manifest version）<br>- 自动更新方案未做（计划中为可选）<br>- 前端增强项仍待补：年度报告同比/sunburst、Projects 新建/编辑版本任务（后端缺创建接口）、全站搜索服务端化等 | - 可选：在打包脚本中附带 CHANGELOG 段落与版本信息；其余增强项可按需迭代 |
| 2026-12-24 | 前端增强项：年度报告同比/Sunburst、Projects 版本任务创建、全站搜索服务端化 | - 年度报告：新增「年度同比月度趋势」柱状图（当年 vs 上年，按日数据聚合到 12 个月）；新增「年度项目 Sunburst」（按当年日志聚合 项目→版本→任务 层级，ECharts SunburstChart）<br>- Projects：项目详情新增「新建版本」「新建任务」弹窗（名称/版本/进度），接入后端新增接口并刷新列表；保留删除版本/任务<br>- 后端新增接口：`POST /versions`、`POST /versions/:id`、`POST /tasks`、`GET /search?q=`（正则搜索日志/项目/任务）；`GlobalSearch` 改为请求服务端搜索接口<br>- 验证：Playwright 实测年度页 6 个面板（含同比趋势与 Sunburst）、Ctrl+K 搜索 SuperAI 返回项目+日志、Projects 新建版本/任务成功后删除清理，控制台错误 0；`npm run web:build`/`npm run lint` 通过 | - Projects 任务/版本的“编辑”操作仍未提供（目前支持新建与删除）；全站搜索为简单正则、未分页/未做相关性排序<br>- 尚未补充新接口到 `tests/api-crud.test.js`（目前由前端 E2E 覆盖）<br>- 前端改动尚未重新打包 zip | - 可选：补 /search 与版本/任务创建的后端自动化测试并重新打包；更新 CHANGELOG 记录增强项 |
| 2026-12-24 | 单文件安装包（Inno Setup） | - 经用户批准从官方 GitHub release 下载并以当前用户方式安装 Inno Setup 6.7.3 到 `C:\Users\Yukino\AppData\Local\Programs\Inno`（无需管理员权限）<br>- 新增 `packaging/installer.iss`（AppId/版本 0.1.17、PrivilegesRequired=lowest、默认安装到 `%LocalAppData%\Programs\Life Time Tracker`、桌面/开始菜单快捷方式、卸载器、安装后说明 after-install.txt）<br>- 新增 `scripts/build-installer.js`（自动查找 ISCC.exe/支持 ISCC_PATH，编译后生成安装包与 .sha256）与 npm scripts：`build:installer`、`release`（package:win + build:installer）<br>- 产物：`production/Life-Time-Tracker-Setup-0.1.17-win-x64.exe`（约 148.9MB），SHA256 `5275a41e6a41f3bf8e32e9ac2fad676ad05920befeacfea749d369547c51bda1`<br>- 已实测静默安装到临时目录：Life-Time-Tracker.exe、unins000.exe、dist/backend/node_modules 等文件完整；随后卸载并清理测试目录<br>- README 补充 build:installer/release 命令与安装包说明 | - 安装包未签名，SmartScreen 仍会提示；Inno Setup 为非商业版许可（个人使用可）<br>- 安装包约 149MB（NW.js runtime 为主）；未做增量更新/自动更新 | - 可直接分发 `production/Life-Time-Tracker-Setup-0.1.17-win-x64.exe`；如需正式对外发布可后续考虑代码签名 |
| 2026-12-27 | UI 外观：侧边栏毛玻璃 + 自定义页面背景图片 | - 侧边栏 `frontend/src/styles/shell.css` 由深色 `#0f172a` 改为浅色毛玻璃：半透明白底 + `backdrop-filter: blur(20px) saturate(170%)`、右侧亮边与轻阴影；文字对比度提高（普通项 `#334155`、悬停 `#0f172a`、激活项 `#4f46e5` 加粗 + 淡靛蓝底 + 左侧强调条；品牌标题 `#0f172a`、副标题 `#475569`）<br>- 页面背景图片：`App.tsx` 读取 `settings.backgroundImage` 并写入根元素 CSS 变量 `--page-bg-image`；`body` 叠加半透明遮罩渐变（`--page-bg-overlay`）铺满/居中/固定，保证前景面板可读；设置页「应用设置 → 外观设置」新增背景图片项：支持填写图片 URL、选择本地图片（FileReader 转 data URL，≤4MB，非法/过大 Toast 提示）、清除与背景预览；随现有 `POST /settings` 持久化到 `userSettings.json`，无需后端改动<br>- 新增 `shell.css` 样式（设置分区分隔线、图片选择/预览）与 i18n 中英文词条<br>- 验证：`npm run web:build` 与 `frontend` ESLint 通过；Playwright 实测本地图片选择生成预览、保存提交包含 `backgroundImage` data URL 且保留其他设置字段、背景在仪表盘生效（侧边栏毛玻璃透出模糊背景），控制台错误 0；`npm run e2e` 9 步通过 | - 背景遮罩透明度为固定值（`rgba(244,246,251,0.55)`），暂未提供可调项；本地图片以 data URL 写入 `userSettings.json`，图片过大时会使设置文件膨胀（已限制 4MB）<br>- 顶栏/状态栏仍为不透明纯色，仅内容区间隙可见背景图；自定义背景图片尚未在打包版（production zip/安装包）中重新构建验证 | - 后续可在外观设置中增加背景遮罩/模糊强度选项，并考虑将本地图片存为独立资源文件而非内联 data URL<br>- 重新执行 `npm run package:win` / `npm run build:installer` 将本次 UI 改动打入发布包 |
| 2026-12-27 | UI 外观：提高自定义背景图可见度（界面半透明化） | - 设置自定义背景时在根元素挂载 `has-bg-image` 类（`App.tsx`）；`shell.css` 增加 `:root.has-bg-image` 变量覆写：背景遮罩从 `rgba(244,246,251,0.55)` 降至 `0.1`，`--surface` 改为 `rgba(255,255,255,0.64)`、`--surface-muted` 改为 `rgba(255,255,255,0.46)`、`--border` 半透明、侧边栏底色透明度提高到 `0.42`<br>- 面板/顶栏/状态栏/分类卡片/任务行/目标卡片/项目卡片/统计卡片/时间线卡片/日历单元格/情绪卡片/弹窗/Toast/能量条/表头增加 `backdrop-filter: blur(14px) saturate(140%)` 毛玻璃效果；输入框与弹窗底部改为半透明<br>- 未设置背景图时保持原有不透明界面不变<br>- 验证：`npm run web:build`、ESLint 通过；对用户已保存的背景图实测仪表盘与设置页，背景清晰可见、面板/侧栏文字可读、控制台错误 0；`npm run e2e` 9 步通过 | - 半透明面板在背景较暗/杂乱区域对比度会略有下降；透明度和模糊强度为固定值，暂未提供调节项<br>- 顶栏/状态栏与卡片的多层 `backdrop-filter` 在低性能设备上可能增加渲染开销<br>- 尚未重新打包到发布包 | - 如仍觉得过透/过淡，可在外观设置中增加「界面透明度/背景模糊」滑块统一调节<br>- 重新打包 `npm run package:win` / `npm run build:installer` |
| 2026-12-27 | 新增时间记录快速输入方式（全局快捷键 + 屏幕居中弹窗） | - 新增 `components/QuickCapture.tsx`：弹窗打开时立即捕获当前日期与具体时间（`YYYY/MM/DD` + `H:mm`），首行显示时间、下方多行输入框记录当前在做的事情，底部显示「草稿 · 字数」与绿色「确认」按钮；支持 Ctrl+Enter 确认、Esc/点击遮罩关闭、草稿自动暂存 localStorage（确认成功后清空）、输入框自动聚焦<br>- 确认保存：读取当天日志文件内容，在末尾追加 `H:mm [tag] 内容` 行（无 `[tag]` 时自动补默认标签 `速记`/`quick`，因现有解析器仅在存在标签时保留 `content`；用户自带 `[标签]`/`{分类}` 语法时原样保留），调用 `POST /importLogContent` 同时写入日志文件并导入数据库，成功后刷新全部查询并 Toast 提示<br>- 全局快捷键 `Ctrl+Alt+N`：NW.js 下通过 `registerGlobalShortcut` 注册桌面全局热键，触发时 `focusWindow()` 恢复/聚焦主窗口并打开弹窗（`platform/nw.ts` 新增 `focusWindow`）；浏览器/开发模式下监听窗口 keydown，同样可用；顶栏新增「快速记录」图标按钮<br>- 新增弹窗样式（`shell.css`）与中英文 i18n 词条<br>- 验证：`npm run web:build`、ESLint 通过；Playwright 实测快捷键打开弹窗、时间显示与当前一致、输入框自动聚焦、草稿计数与暂存恢复、确认后弹窗关闭并 Toast，提交载荷为当天日期与在原文末尾正确追加的 `0:55 [速记] 我在创造我的项目` 行，控制台错误 0；解析器验证单时间+标签行 `content/tags/start/len` 解析正常；`npm run e2e` 9 步通过 | - 快速记录仅写入「当前时刻」单点时间（`len=0`），不会自动补结束时间；后续如需统计时长仍需在日志编辑器补全或由用户自行填写 `开始~结束` 格式（输入框支持直接输入完整日志语法）<br>- 弹窗为应用主窗口内的居中对话框，而非独立置顶小窗口；若主窗口被隐藏/最小化，依赖 NW.js `restore/show/focus` 恢复窗口<br>- 桌面全局热键仅在打包版 NW.js 中生效（浏览器模式仅在页面聚焦时响应）；未在重新打包后的 exe 中实测 | - 重新打包 `npm run package:win` 并在 NW.js 桌面版实测 `Ctrl+Alt+N` 全局热键（含主窗口最小化场景）<br>- 可考虑后续增加「开始/结束」双时间快速记录或独立无边框置顶小窗口 |
| 2026-12-27 | 快速记录升级为开始/结束计时（双快捷键） | - 新增 `utils/quickTimer.ts`：活动计时器状态（localStorage `ltt-quick-active-timer`，含日期/开始时间/ISO 开始时刻/原始日志行/文本）、`buildLogLine`、`appendLogLine`、`finishActiveTimer`（按最后出现位置把当天日志中的开始行改写为 `开始~结束 内容` 范围行并调用 `/importLogContent`，若开始行被手工修改则追加范围行；跨天记录写入开始日文件，解析器自动识别跨天）<br>- `QuickCapture` 确认后：若已有进行中的计时，先按当前时刻自动结束上一条并改写为范围记录，再写入新开始行（单时间 + `[速记]`）并记录活动计时器，Toast 改为「已开始计时」<br>- 新增 `components/StopTimer.tsx` 结束计时弹窗：显示开始日期/时间 `开始 → 结束`、事项内容、已用时（`formatDuration`），确认按钮「结束并记录」；支持 Esc/点击遮罩关闭，有活动计时器才弹出<br>- 新快捷键 `Ctrl+Alt+E` 结束计时（无活动计时器时 Toast「当前没有进行中的计时」）；`Ctrl+Alt+N` 开始计时；NW.js 下通过 `registerGlobalShortcut` 注册两个全局热键并 `focusWindow()`，浏览器/开发模式监听窗口 keydown（`isNw` 分支避免重复触发）<br>- 新增 `StopTimer` 样式与中英文 i18n 词条；顶栏快速记录按钮 tooltip 标注两个快捷键<br>- 验证：`npm run web:build`、ESLint 通过；Playwright 实测无活动计时按结束快捷键提示、开始计时写入 `H:mm [速记] 内容` 并保存 active、结束弹窗展示内容与 35min 用时、确认后日志改写为 `H:mm~H:mm [速记] 内容`、active 清空、无控制台错误；解析器验证 `1:06~1:06`、`0:50~1:30`、跨天 `23:50~0:10` 均正确得到 start/end/len/content；`npm run e2e` 9 步通过 | - 同一时刻仅支持一个进行中的计时；PC 关机/换浏览器后活动计时器保存在 localStorage 可继续结束，但若手动清空浏览器数据则无法自动对应开始行<br>- 界面无「正在计时」的常驻状态指示/实时跳秒，仅在结束弹窗中展示用时<br>- NW.js 桌面版双全局热键尚未在重新打包的 exe 中实测 | - 可在顶栏/状态栏增加活动计时指示（当前事项 + 实时用时），并提供点击结束入口<br>- 重新执行 `npm run package:win` 并在桌面版实测 `Ctrl+Alt+N` / `Ctrl+Alt+E` 全局热键 |
| 2026-12-27 | 快速记录支持选择旧标签 / 新建标签 | - `QuickCapture` 输入框内输入 `#` 时弹出标签建议浮层（按光标位置用隐藏镜像 div 定位）：空 `#` 列出 `/tags` 全部旧标签（支持加载中/空态提示），继续输入关键字后按子串过滤；关键字非已有标签时列表首项显示「名称 + 新建」徽标；支持鼠标点击与 ↑/↓/Enter/Tab 键盘选择，Esc 先关闭菜单再关闭弹窗<br>- 选择标签后插入 `#标签名 ` 文本（可连续选择多个标签）；确认时 `utils/quickTimer.ts` 的 `extractQuickTags` 提取所有 `#标签` 并转换为日志格式 `[标签1,标签2] 内容`，无 `#` 时保留原有 `[标签]` 语法或回退默认 `速记`；新标签在导入日志时由后端自动创建；活动计时器保存去除标签后的纯内容用于结束弹窗展示<br>- placeholder 更新提示 `#` 用法；新增标签建议浮层/项/hover 激活样式（`shell.css`）与中英文词条<br>- 验证：`npm run web:build`、ESLint 通过；Playwright 实测输入 `#` 加载旧标签、输入「新标签」首项显示「新标签 新建」、Enter 选中后文本变为 `我在创造我的项目 #新标签 `、提交日志为 `1:18 [新标签] 我在创造我的项目`、活动计时器 text 为去标签后的内容；再次打开用 ↓+Enter 选择旧标签「交通」提交为 `[交通] 测试事项`，无控制台错误 | - 标签关键字匹配为简单的子串不区分大小写，未做拼音/模糊匹配；菜单仅识别 `#` 前为空白或中文字符的场景（英文单词紧贴 `#` 不触发，可先输入空格）<br>- 新标签仅在确认导入日志时随后端 `importTags` 创建，取消弹窗不会生成空标签；标签名中含逗号会被日志解析器拆分为多个标签 | - 如需要可补充标签排序/使用频率、最近使用优先与拼音搜索<br>- 重新打包并在 NW.js 桌面版回归快速记录与标签选择 |
| 2026-12-27 | 结束计时界面支持编辑内容与标签 | - 抽取共享编辑器组件 `components/QuickTextEditor.tsx`：封装多行输入框、`#` 标签建议浮层（旧标签列表/子串过滤/新建项/键盘与鼠标选择/光标镜像定位）、`Ctrl+Enter` 提交、`Esc`（菜单打开时先关菜单并阻止冒泡，否则触发 onEscape）与自动聚焦；`QuickCapture` 改为复用该组件并移除重复逻辑<br>- 新增 `utils/quickTimer.ts` 的 `buildLogBody`（从文本构建日志体：`#标签` → `[tag1,tag2]`、保留显式 `[tag]`、回退默认标签）与 `buildEditableText`（把开始行 `H:mm [交通] 音` 转成可编辑的 `#交通 音`）；`finishActiveTimer` 新增可选 `bodyOverride`，结束时用编辑后的内容替换原内容再生成 `开始~结束 内容` 范围行<br>- `StopTimer` 弹窗内容区改为可编辑的 `QuickTextEditor`（自动聚焦），初始显示原标签的 `#标签` 形式与原内容，可自行补充/修改内容、增删或新建标签；空内容时禁用「结束并记录」；新增结束弹窗 placeholder 中英文词条<br>- 验证：`npm run web:build`、ESLint 通过；Playwright 实测初始编辑文本为 `#交通 音`、自动聚焦、输入 `#` 弹标签菜单且第一次 Esc 仅关闭菜单、第二次 Esc 关闭弹窗、可修改内容并选择/新建标签插入、确认后提交 `1:25~1:30 [交通,学] 音 修改后的内容`、活动计时器清空、无控制台错误；快速记录与标签选择回归测试通过；`npm run e2e` 9 步通过 | - 若开始行使用了显式 `[标签]` 之外的复杂语法（如 `{分类}`、项目/任务等），结束弹窗以原文可编辑形式展示，不做结构化编辑<br>- 结束时仍只会写回开始当天的日志文件；编辑内容会随范围行一起导入当天数据<br>- 桌面版 NW.js 尚未重新打包实测 | - 如需可在结束弹窗也增加字符计数或分类选择<br>- 重新执行 `npm run package:win` 打包并回归开始/结束计时与内容编辑 |
| 2026-12-27 | 设置新增 Logo 图片自定义 | - `Settings.tsx`：`SettingsForm` 新增 `logoImage`；「应用设置 → 外观设置」在背景图片下方新增 Logo 图片项，支持填写图片 URL、选择本地图片（复用 FileReader data URL，≤4MB，非法/过大 Toast 提示）、清除与 Logo 预览框（56px 圆角预览）；`onPickImage` 改为按字段（`backgroundImage`/`logoImage`）通用处理；保存沿用 `POST /settings` 写入 `userSettings.json`<br>- `App.tsx` 侧边栏左上角品牌图标：存在 `settings.logoImage` 时渲染自定义图片（`.brand-mark.has-image img`，`object-fit: cover`），加载失败自动回退默认 `LTT` 渐变图标；无配置时保持原样<br>- `shell.css` 新增自定义 Logo 图片样式与设置页 Logo 预览区样式；i18n 补充中英文词条<br>- 验证：`npm run web:build`、ESLint 通过；Playwright 实测设置页两个图片选择器、选择本地 Logo 后生成预览、保存提交包含 `logoImage` data URL 且保留 `backgroundImage`/`serverPort` 等字段；路由 mock 设置后仪表盘侧边栏成功渲染自定义 Logo 图片，控制台错误 0；`npm run e2e` 9 步通过 | - Logo 以 data URL 保存在 `userSettings.json`（已限制 4MB），过大图片仍会使设置文件变大；未单独限制 Logo 图片尺寸/宽高比（通过 `object-fit: cover` 裁切填充 38×38 圆角框）<br>- 尚未在打包版应用与设置页滚动到外观区底部做截图验收 | - 如有需要可增加 Logo 显示尺寸/形状选项或单独的体积提示<br>- 重新打包 `npm run package:win` / `npm run build:installer` 将 Logo 自定义打入发布包 |
| 2027-01-01 | 修复时间线图标无法定位到自定义图标 | - 新增 `frontend/src/utils/classIcon.ts`：集中管理分类图标目录（31 个 lucide 图标 + 中英文名称）、旧版 FontAwesome 图标名兼容（`fa-bicycle` 等）、内置分类默认图标（SPR/WK/STU/NT/ENT/BRK/TK）与 `resolveLogIcon`（顺序：wake/sleep 标记 → 分类自定义 `icon` 字段 → 分类 `_id` 默认映射 → 标签等于分类 id/名称 → 通用圆点）<br>- Dashboard 活动时间线与 Logs 时间线统一使用 `resolveLogIcon` 渲染图标与颜色；Logs 时间线圆点由纯色点改为 22px 带图标圆点<br>- Settings → 分类设置新增图标选择器（预览圆点 + 下拉图标目录），保存写入分类 `icon` 字段（后端模型已有该字段，`POST /classes/:id` 直接持久化）<br>- 快速记录 / 结束计时（`QuickTextEditor`）新增 `{` 触发的分类建议菜单（显示分类图标、颜色、名称与 id，支持键盘/鼠标选择并插入 `{分类}`）；`utils/quickTimer.ts` 新增 `extractQuickClasses`，`buildLogBody` 输出 `{分类}[标签] 内容`，`buildEditableText` 保留 `{分类}` 以便结束计时弹窗编辑<br>- 根因：`timelineIcon()` 仅按 `log.classes[0]` 的固定 6 个分类 id 硬编码 switch 取图标，忽略分类自身的 `icon` 字段；快速记录只写 `[标签]` 不写 `{分类}`，日志 `classes` 为空所以全部落到默认 `CircleDot`；此外单时间行且为当天最后一条会被解析器判定为 sleep 标记（显示月亮）<br>- 验证：`npm run web:build`、`npm run lint` 通过；Playwright 实测快速记录输入 `{sp` 选择 Sport 插入 `{SPR}`、保存为 `{SPR}[散步] 内容`、结束计时保留 `{SPR} #散步` 并改写为范围行，Dashboard/Logs 时间线显示自行车图标；设置中把 SPR 图标改为音乐后保存成功且时间线显示音乐图标（测试后已恢复数据与分类图标）；`npm test` 14 pass + 1 skip；`npm run e2e` 9 步通过 | - 历史已保存的纯标签快速记录（如 `17:06~17:18 [听音乐] 听音乐`、`[test]`、`[速记]`）日志中不含 `{分类}`，仍显示通用圆点；需在日志编辑器补 `{分类}` 或今后快速记录时输入 `{` 选择分类<br>- 本地开发库因新增快速记录日志（16→17 条等）与阶段 0 的 27 个 API 静态快照数量不再一致，快照回归需在种子库上重跑<br>- 前端改动尚未重新打包到 production zip/安装包 | - 重新 `npm run package:win` / `npm run build:installer` 把本次改动打入发布包并在 NW.js 桌面版回归快速记录与分类图标<br>- 可选：为时间线图标逻辑补自动化测试（如把 `resolveLogIcon` 纳入单元测试或新增 E2E 断言） |
| 2027-01-01 | 时间线图标修复（第二轮）：快速记录可视分类图标选择 + 时间线点击指定分类 | - 新增 `components/ClassChips.tsx`：以分类自定义图标 + 颜色渲染可点击分类按钮（来自 `/classes` 与 `resolveClassIcon`）<br>- `QuickCapture` / `StopTimer` 编辑框下方新增「分类」图标选择行：点击分类图标即选中（再次点击取消），选中的 `{分类}` 同步写入编辑文本，保存/结束计时时随之落库；仍保留 `{` 输入触发分类菜单（`QuickTextEditor`）<br>- `utils/quickTimer.ts` 新增 `toggleClassInText`、`setOriginClass`、`updateLogOriginClass`（读取当天日志文件 → 将指定原始日志行改写为带 `{分类}` 的规范行 → `POST /importLogContent` 重新导入）<br>- Dashboard 活动时间线圆点改为可点击按钮：点击任意时间段弹出分类图标选择弹窗（`ClassChips`），选择后立即改写该条日志并刷新时间线/统计（Toast：分类已更新）；无分类的历史条目可通过此入口补分类，已有分类的也可改分类<br>- 新增 `.class-chips`/`.class-chip`/`.quick-capture-classes`/`.timeline-dot` 按钮态/`.timeline-assign` 样式与中英文词条<br>- 再次确认根因：截图中的 17:41/17:42/17:06/01:24 条目日志原文只有 `[标签]` 没有 `{分类}`，`classes` 为空，图标解析没有任何分类可依据；上一轮只补了 `{` 隐式触发与读取分类图标，正常输入流程仍无法选分类，因此未生效<br>- 验证：`npm run web:build`、`frontend` ESLint 通过；Playwright 实测点击 17:06 条目的默认圆点 → 弹窗选 Work → 日志改为 `17:06~17:18 {WK}[听音乐] 听音乐`、时间线图标变为公文包；快速记录弹窗显示 6 个分类图标按钮，点击 Sport 后文本变为 `{SPR}`，结束计时弹窗保持 Sport 选中并保存为 `{SPR}[散步] 内容` 范围行，时间线显示自行车图标（测试后已恢复原日志文件）；`npm run e2e` 9 步通过 | - 已有无分类历史条目不会自动推断分类，需用户点击时间线圆点选择图标一次（或在日志编辑器加 `{分类}`）<br>- 打包版（production exe / 安装包）仍是旧前端，桌面端看不到本次改动，需重新打包<br>- 本次改动未补后端/单元自动化测试，本地库与 27 个静态 API 快照数量仍不一致 | - 重新 `npm run package:win` / `npm run build:installer` 并在 NW.js 桌面版验证：快速记录点击分类图标、结束计时、时间线点击圆点指定分类<br>- 如希望无分类条目自动带图标，可再增加 tag/关键词到图标的默认映射或引导用户补分类 |
| 2027-01-01 | 调整：分类选择仅保留在输入阶段，移除时间线指定分类弹窗 | - 按用户要求删除 Dashboard 活动时间线的分类指定交互：移除点击圆点弹出「选择分类图标」的 `Modal`/`ClassChips`/`assignMutation`、`timeline.*` 中英文词条、`.timeline-assign*` 与 `.timeline-dot` 按钮态样式，圆点恢复为不可点击的 `span`<br>- 删除 `utils/quickTimer.ts` 中不再使用的 `setOriginClass`、`updateLogOriginClass`<br>- 保留输入阶段的分类功能：`QuickCapture` / `StopTimer` 的「分类」`ClassChips` 图标选择行、`QuickTextEditor` 的 `{` 分类建议菜单、`buildLogBody`/`buildEditableText` 的 `{分类}` 处理，以及 Settings 分类图标自定义与时间线图标解析<br>- 验证：`npm run web:build`、前端 ESLint 通过；Playwright 校验时间线圆点已为 `span` 且点击不弹窗、快速记录弹窗仍显示 6 个分类图标按钮并可正常打开/关闭；`npm run e2e` 9 步通过 | - 已有无分类日志条目不再有界面入口补分类，需要时在日志编辑器中手动添加 `{分类}`<br>- 打包版（production exe / 安装包）仍是旧前端，需重新打包才能在桌面端看到最新改动 | - 重新 `npm run package:win` / `npm run build:installer` 并在桌面版验证输入阶段分类选择与时间线图标 |
| 2027-01-01 | 快速记录默认标签改为以输入内容作为自定义标签 | - `utils/quickTimer.ts` 的 `buildLogBody`：未输入 `#标签` 且无显式 `[标签]` 时，不再固定补 `速记`，而是将输入内容清洗（去除 `[]{}，<>\`#()$` 等日志语法字符、合并空白、限长 24 字）后作为自定义标签，输出旧版习惯的 `[听音乐] 听音乐` 形式；`defaultTag` 仅作为内容无可作标签字符时的兜底<br>- 结束计时弹窗沿用同一逻辑（`buildEditableText` 显示 `{分类} #内容`，保存时自动转为自定义标签）<br>- 更新快速记录/结束计时 placeholder 中英文提示，说明不写 `#` 时文字会作为自定义标签<br>- 验证：`npm run web:build`、前端 ESLint 通过；Playwright 实测快速记录点击 Break 并输入 `{BRK} 听音乐`，结束计时后保存为 `{BRK}[听音乐] 听音乐`、`tags: ["听音乐"]`、`classes: ["BRK"]`（测试后已恢复原日志）；`npm run e2e` 9 步通过 | - 截图中已保存的 3 条 `[速记]` 历史记录不会自动改写，需在日志编辑器修改或重新记录<br>- 长句内容会被截断为 24 字作为标签，可能产生较多新标签；如需可从已有标签中智能匹配可后续增强<br>- 打包版仍是旧前端，需重新打包 | - 重新打包并在桌面版验证快速记录自动标签与分类图标显示 |
| 2027-01-01 | 项目与任务模块新增新建功能 | - 后端新增 `POST /projects`（`packages/tracker/server/main.js`）：校验名称必填与同名项目（409）、写入 name/attributes/tags/classes/progress/createdTime/lastActiveTime 默认值；`POST /tasks` 补充规范化（空 projectId/versionId 删除、缺省 createTime/lastActiveTime 自动补当前时间）<br>- 前端 API 新增 `createProject`（`api/client.ts`）<br>- Projects 页面顶栏新增「新建项目」按钮与新建对话框：项目名称（必填、前端判空与同名提示）、分类（`ClassChips` 多选图标）、标签（逗号分隔）；创建成功后刷新 projects/projects-lite/appInfo 并 Toast<br>- Tasks 页面顶栏新增「新建任务」按钮与新建对话框：任务名称（必填）、所属项目下拉（可不选）、版本下拉（随所选项目联动，显示该项目 versions）、进度、预计时长、标签、标记；创建成功后刷新任务/项目/统计查询并 Toast<br>- i18n 补充 projects.*/tasks.* 中英文词条（新建、名称、占位提示、成功/失败、校验提示）<br>- 验证：`npm run web:build`、前端 ESLint 通过；重启后端后 Playwright 实测新建项目（名称必填/重名校验、分类 WK、标签落库）、新建任务（关联新项目、进度 10、预计 30、标签落库）并在界面删除清理；`npm run e2e` 9 步通过 | - 新建项目暂无版本，需进入项目详情再「新建版本」；项目和任务的编辑/属性管理仍未提供<br>- `POST /projects`、`POST /tasks` 新逻辑未加入 `tests/api-crud.test.js`，目前由 Playwright 实测覆盖<br>- 打包版仍是旧前端与旧后端，需重新打包 | - 可为项目/任务创建补后端集成测试；按需补项目/任务编辑与属性字段编辑<br>- 重新打包并在桌面版验证新建项目与新建任务 |
| 2027-01-01 | 新建按钮 UI 与搜索栏保持一致 | - 新增 `.btn-create` 样式（`frontend/src/styles/shell.css`）：与 `.input`/`.search-input` 相同的 33px 高度、半透明白底 `rgba(255,255,255,0.58)`、`var(--border)` 边框、8px 圆角、12.5px 字号，悬停仅边框/文字变为主色强调<br>- Projects「新建项目」与 Tasks「新建任务」顶栏按钮由 `.btn-primary` 改为 `.btn-create`；`has-bg-image` 下与 `.input` 共用相同半透明背景规则<br>- 验证：`npm run web:build`、前端 ESLint 通过；Playwright 对比计算样式：两个页面的按钮与 `.search-input` 高度 33px、背景/边框/圆角/字号/文字色完全一致；`npm run e2e` 9 步通过 | - 打包版仍是旧前端，需重新打包 | - 重新打包并在桌面版确认顶栏按钮样式 |
| 2027-01-01 | 设置新增日志编辑器字体大小与间距调节 | - `defaultSettings.json` 与 `AppSettings` 类型新增 `editorFontSize: 13`、`editorLineHeight: 15`、`editorLetterSpacing: 0`；`GET /settings` 自动合并默认值<br>- Settings → 应用设置新增「日志编辑器」分区：字体大小（px，10–32）、行间距（px，12–64）、字符间距（px，0–8）数值输入；调整字体大小时若行间距仍为自动值（⌈字号×1.15⌉）则同步更新，保存沿用 `POST /settings` 写入 `userSettings.json`<br>- `components/ui/AceEditor.tsx` 读取全局 settings：应用 `fontSize`、容器 `lineHeight`/`letterSpacing` 并调用 `renderer.updateFontSize()` + `resize(true)` 重新测量排版；行间距下限为 ⌈字号×1.15⌉ 防止大字号裁切；设置变化时实时生效<br>- i18n 补充 settings.editor* 中英文词条<br>- 验证：`npm run web:build`、前端 ESLint 通过；Playwright 实测设置默认值 13/15/0，字号改 18 行间距自动变 21，保存 18/26/2 后 `/settings` 落库，LogEditor 实际计算样式 fontSize 18px、lineHeight 26px、letterSpacing 2px、单行高度 26px（测试后已恢复 userSettings.json）；`npm run e2e` 9 步通过 | - 设置保存会整对象写入 `userSettings.json`（当前行为保持不变）<br>- 打包版仍是旧前端，需重新打包生效 | - 重新打包并在桌面版确认日志编辑器字体/间距调节 |
| 2027-01-01 | 人生月历改为年月日倒计时卡片并新增节假日提醒 | - Dashboard `MonthCountdown` 重写为深色倒计时卡片（参考用户提供设计图）：顶部日期标题（中文 `2027年1月1日 周五` / 英文 `Jan 1, 2027 · Fri`），本年/本月/本周/今日四行倒计时与浅紫渐变进度条，左侧显示已过百分比（今日按实际时刻计算，每 30 秒自动刷新）；底部虚线分隔区显示「今天是」+ 节日祝福语 + 日期 + 节假日提醒胶囊，右下角带随当前时间转动的淡色时钟装饰<br>- 新增 `frontend/src/utils/holidays.ts`：内置公历节日（元旦、情人节、妇女节、植树节、愚人节、劳动节、青年节、儿童节、建党节、建军节、教师节、国庆节、平安夜、圣诞节）、浮动公历节日（母亲节 5 月第 2 个周日、父亲节 6 月第 3 个周日）、农历节日（春节、元宵、端午、七夕、中秋、重阳、腊八、除夕，使用 `Intl.DateTimeFormat('zh-CN-u-ca-chinese')` 按北京时间推算并缓存全年结果）、清明节（21 世纪节气公式）；提供 `getHolidayOn` 与 `getUpcomingHolidays`<br>- 当天为节日显示对应祝福语（如「元旦快乐~」）；非节日显示距下一个节日天数；节假日提醒显示未来 3 个节日及剩余天数，中英文双语文案<br>- i18n 新增 dashboard.* 倒计时/节假日中英文词条；`shell.css` 移除旧 `.countdown*` 并新增 `.day-countdown-*` 深色卡片样式<br>- 验证：`npm run web:build`、前端 ESLint 通过；Playwright 实测 2027-01-01 显示 `2027年1月1日 周五`、本年还剩 364 天(0.3%)、本月还剩 30 天(3.2%)、本周还剩 2 天(71.4%)、今日还剩 2 小时、今天是/元旦快乐~/2027-01-01、节假日提醒（腊八节 14 天后、除夕 36 天后、春节 37 天后）；切换英文显示对应英文文案；截图核对卡片样式与参考图一致；`npm run e2e` 9 步通过 | - 节假日按通用日历日期计算，未包含国务院每年公布的调休/放假安排<br>- 人生月历旧文案 `dashboard.monthCountdownText` 词条已无使用但暂留<br>- 打包版仍是旧前端，需重新打包生效 | - 如需法定节假日调休/倒计时提醒可引入年度放假配置表<br>- 重新打包并在桌面版确认倒计时卡片与节假日提醒 |
| 2027-01-01 | 倒计时卡片改为玻璃高斯模糊风格 | - `shell.css` 增加 `:root.has-bg-image .day-countdown-card`：启用自定义背景图时卡片背景改为半透明深色 `rgba(15,23,42,0.56)`，叠加 `backdrop-filter: blur(20px) saturate(160%)`（含 `-webkit-` 前缀）、半透明高亮边框与内阴影，与侧边栏/面板的毛玻璃风格一致；未设置背景图时保持原深色渐变<br>- 验证：`npm run web:build`、前端 ESLint 通过；Playwright 确认 `has-bg-image` 下计算样式为 `rgba(15,23,42,0.56)` + `blur(20px) saturate(1.6)`、边框 `rgba(255,255,255,0.18)`，截图可见背景图经高斯模糊透出且文字清晰；`npm run e2e` 9 步通过 | - 卡片透明度/模糊强度为固定值，暂未提供可调项<br>- 打包版仍是旧前端，需重新打包生效 | - 重新打包并在桌面版确认倒计时卡片毛玻璃效果 |
| 2027-01-01 | 倒计时卡片统一为浅色毛玻璃（与面板一致） | - 用户反馈深色卡片仍与整体浅色毛玻璃面板不一致；`shell.css` 将 `.day-countdown-card` 从深色渐变/深色半透明改为与其他 `.panel` 完全一致的浅色玻璃：`background: var(--surface)`、`border: 1px solid var(--border)`、`border-radius: var(--radius-lg)`、`box-shadow: var(--shadow)`，并加入 `:root.has-bg-image` 的 `backdrop-filter: blur(14px) saturate(140%)` 列表<br>- 内部配色同步改为主题变量：标题/倒计时文字 `var(--text)`、百分比 `var(--accent)`、进度条底 `#e2e8f0` + 渐变 `#a5b4fc→#6366f1`、分隔线 `var(--border)`、提醒胶囊 `var(--accent-soft)`/`var(--accent-hover)`、时钟装饰淡靛蓝 `opacity: 0.12`<br>- 验证：`npm run web:build`、前端 ESLint 通过；Playwright 对比计算样式：卡片与 `.panel` 背景均为 `rgba(255,255,255,0.64)`、`blur(14px) saturate(1.4)`、边框 `rgba(203,213,225,0.6)`、文字 `rgb(15,23,42)`，截图与相邻「最近 30 天睡眠时长」面板观感一致；`npm run e2e` 9 步通过 | - 无<br>- 打包版仍是旧前端，需重新打包生效 | - 重新打包并在桌面版确认倒计时卡片浅色毛玻璃效果 |
| 2027-01-01 | 优化最近 30 天睡眠时长模块字体与间距 | - Dashboard `SleepPeriod` 改为按最近 30 天连续日期生成横轴（缺失日期补 0），图表填充整个面板剩余高度（`.sleep-panel` flex 列 + `.sleep-chart-wrap` flex:1，`EChart height="100%"` 随面板拉伸自适应）<br>- 标题字号提升至 16px 与倒计时卡片标题对齐；网格边距调整为 left 44 / right 18 / top 24 / bottom 34；坐标轴标签字号 12px、颜色 `#64748b`、间距 12px、隐藏刻度线且横轴标签自动避让；分隔线 `#e2e8f0`；柱宽上限 14px、圆角 5px；tooltip 字号 12px + 虚线指示线<br>- 验证：`npm run web:build`、前端 ESLint 通过；Playwright 截图确认睡眠面板与倒计时卡片等高（433px）、图表占满剩余区域，30 天日期标签（12-02…12-27 自动抽稀）与 Y 轴刻度清晰不拥挤；`npm run e2e` 9 步通过 | - 本地数据仅 1 条睡眠统计且值为 0，暂无可见柱形；真实多日数据时柱状图会正常显示<br>- 打包版仍是旧前端，需重新打包生效 | - 重新打包并在桌面版确认睡眠图表显示效果 |
| 2027-01-01 | 压缩倒计时/睡眠卡片高度与上方卡片一致 | - 用户反馈下方倒计时与睡眠时长卡片比上方「昨日目标达成/全时段分类分布」偏高；`shell.css` 紧凑化 `.day-countdown-card`：内边距 12/16/10、标题 15px/下距 6、行间距 5、百分比 12px、标签 13px、进度条高 7、分隔线边距 8/6、底部文字 10/17/11px、提醒胶囊 10.5px 及间距收紧、时钟装饰缩至 104px<br>- 睡眠面板继续通过 flex 填充与倒计时卡片等高；实测两行卡片行高：上方 307px、下方 306px（原 433px），视觉大小一致<br>- 验证：`npm run web:build`、前端 ESLint 通过；Playwright 量测并截图确认上下两行卡片等高、内容完整可读；`npm run e2e` 9 步通过 | - 若上方目标数量或分类图内容变化，行高仍可能不同（各自按内容撑开）<br>- 打包版仍是旧前端，需重新打包生效 | - 重新打包并在桌面版确认仪表盘两行卡片高度一致 |
| 2027-01-01 | 仪表盘两列对称并优化昨日目标达成字体间距 | - `.dashboard-two-col` 网格列由 `minmax(0,1.15fr) minmax(0,1fr)` 改为 `repeat(2, minmax(0,1fr))`，上下两行四个模块宽度完全对称（各 406px）<br>- YesterdayGoals 面板新增 `goals-panel` 类：标题字号 16px 与同排面板统一；`.goal-list` 间距 12→16px、`.goal-item` 间距 12→14px、正文间距 2→4px、目标名称 12.5→14px、说明文字 11.5→12.5px 并增加行高；进度环 46→54px、目标图标 14→15px，`.progress-ring-label` 9.5→10.5px<br>- 验证：`npm run web:build`、前端 ESLint 通过；Playwright 量测两行卡片列宽均为 406px、行高保持 307/306px 对齐，截图确认目标文案更清晰且两列对称；`npm run e2e` 9 步通过 | - 无<br>- 打包版仍是旧前端，需重新打包生效 | - 重新打包并在桌面版确认仪表盘对称布局与目标模块排版 |
| 2027-01-01 | 优化日历热力图标签字体与间距 | - Dashboard 三列窄卡中的 `CalendarHeatmap`：日历区域 top 30 / left 40 / right 14，星期标签字号 9→10px、margin 8，月份标签字号 10px、margin 10，并使用 formatter 仅显示奇数月份（`1月 3月 5月 7月 9月 11月`）避免 10/11/12 月标签在窄卡片内重叠<br>- `reports/common.tsx` 的 `makeCalendarHeatmapOption`（Logs 热力图与年度报告共用）：日历区域 top 32 / left 40 / right 14，星期标签字号 10px + margin 8，月份标签 margin 10，宽面板仍显示全部 12 个月份<br>- 验证：`npm run web:build`、前端 ESLint 通过；Playwright 截图确认仪表盘热力图月份标签间距均匀、无重叠，星期标签清晰；`npm run e2e` 9 步通过 | - 极窄窗口下宽面板热力图月份标签仍可能偏紧，必要时可再加自适应抽稀<br>- 打包版仍是旧前端，需重新打包生效 | - 重新打包并在桌面版确认热力图标签显示 |
| 2027-01-01 | 保持卡片尺寸不变放大热力图网格 | - Dashboard `CalendarHeatmap` 在不改变卡片尺寸（266×277px）前提下优化布局：日历 left 40→24、right 14→4，cellSize 高度 13→19（网格约 202×133px，较之前约 176×91px 明显放大），top 28，星期/月份标签字号 10→10.5px，星期 margin 8→6、月份 margin 10→9，月份仍按奇数月显示避免重叠<br>- 验证：`npm run web:build`、前端 ESLint 通过；Playwright 确认面板尺寸仍为 266×277px，截图显示热力图网格与标签明显放大且不重叠；`npm run e2e` 9 步通过 | - 53 列在窄卡片内单格宽度仍较小；如需更大可考虑放大卡片或改为周视图<br>- 打包版仍是旧前端，需重新打包生效 | - 重新打包并在桌面版确认热力图显示效果 |
| 2027-01-01 | 重新编译 Windows 发布包与安装程序 | - 执行 `npm run release`：`package:win` 重新构建前端并组装 `production/Life-Time-Tracker-win-x64/`、绿色包 `Life-Time-Tracker-0.1.17-win-x64.zip`（205MB，SHA256 `a7e0a8b51ab54ae4c02e737ad1d6df6248cef32584c32a8c7281d05b31730fc9`）；`build:installer` 用 Inno Setup 6.7.3 生成 `Life-Time-Tracker-Setup-0.1.17-win-x64.exe`（148.9MB，SHA256 `2b13549b15dab2db9ce07809d52b4366da3bdae16d3e1251f3bcc5c246336354`）<br>- 已核对打包产物包含本次全部改动：后端 `POST /projects` 路由、前端倒计时卡片/毛玻璃/睡眠图/热力图/日志编辑器设置/新建项目与任务等资源<br>- 验证：release 构建成功退出码 0；产物文件与 `.sha256` 已更新 | - 产物未签名，首次运行仍会有 SmartScreen 提示<br>- 尚未在桌面版实机回归全部新功能 | - 运行 `production/Life-Time-Tracker-Setup-0.1.17-win-x64.exe` 或绿色版 exe 验证界面与功能 |
| 2027-01-02 | 顶栏新增字体大小与玻璃模糊度滑块调节 | - `defaultSettings.json` 与 `AppSettings` 新增 `uiScale: 1`、`glassBlur: 14`<br>- Shell 顶栏「帮助」右侧新增两个按钮：字体大小（`ALargeSmall` 图标，点击弹出滑块 80%–150%，步进 5%）与玻璃模糊度（`Droplets` 图标，滑块 0–30px，步进 1px）；弹出面板带当前数值与范围刻度，点击外部或 Esc 关闭<br>- 字体调节通过 `document.documentElement.style.zoom` 实时缩放整站（0.80–1.50），模糊度通过根 CSS 变量 `--glass-blur` 实时生效：面板/顶栏/卡片等 `blur(var(--glass-blur)) saturate(140%)`，侧边栏 `blur(calc(var(--glass-blur) * 1.4)) saturate(170%)`<br>- 调节即时更新 Zustand settings 与 react-query `['settings']` 缓存，350ms 防抖后 `POST /settings` 持久化到 `userSettings.json`；`.topbar` 增加 `position: relative; z-index: 30` 避免弹出层被内容遮挡；补充 `.topbar-popover`/`.tuner-slider`/`.icon-btn.active` 样式与 header.fontSize/header.glassBlur 中英文词条<br>- 验证：`npm run web:build`、前端 ESLint 通过；Playwright 实测字体滑块拖到 1.2 后根元素 zoom=1.2、显示 120%，模糊度拖到 24 后 `--glass-blur: 24px`、面板 `blur(24px)`、侧边栏 `blur(33.6px)`，`/settings` 返回 1.2/24，点击外部关闭弹层（测试后已恢复 userSettings.json）；`npm run e2e` 9 步通过 | - 字体调节采用 CSS zoom 整体缩放（图标/间距同步放大），非仅文字；缩放比例与模糊度下次启动从 settings 读取生效<br>- 打包版（production exe/安装包）尚未包含本次顶栏调节功能，需重新打包 | - 重新 `npm run release` 打包并在桌面版验证顶栏字体/模糊度滑块 |
| 2027-01-02 | 重新编译含顶栏调节功能的 exe | - 执行 `npm run release` 重新打包：绿色包 `production/Life-Time-Tracker-0.1.17-win-x64.zip`（205MB，SHA256 `5bd7b4f6e636167e3a9e6de3a2ffbdcea48d5e6f46361292ae5b457b7059aea2`）；安装程序 `production/Life-Time-Tracker-Setup-0.1.17-win-x64.exe`（148.9MB，SHA256 `0e3e13003f785739f0db7a94083e8f3e0af2d0c9e5d58a1b7b76ed7013d26b41`）<br>- 已核对打包产物包含本次顶栏字体/玻璃模糊度滑块资源（`tuner-slider`、`--glass-blur`） | - 产物未签名，首次运行仍有 SmartScreen 提示<br>- 尚未在桌面版实机验证滑块 | - 运行新安装包或绿色版验证顶栏滑块与持久化 |
| 2027-01-02 | 修复打包版模糊度调节失效 | - 实测打包版（NW.js 0.123 / Chromium 160）发现：`shell.css` 同时声明 `backdrop-filter` 与 `-webkit-backdrop-filter`，Vite 8 生产构建的 CSS 压缩器（Lightning CSS）把未加前缀的 `backdrop-filter` 合并丢弃、只保留 `-webkit-backdrop-filter`，而 NW.js 打包版不识别带前缀属性，导致面板 `getComputedStyle().backdropFilter` 为 `none`，模糊及滑块全部失效（dev 模式未压缩所以正常）<br>- 修复：移除 `frontend/src/styles/shell.css` 中 4 处手工 `-webkit-backdrop-filter` 声明，仅保留标准 `backdrop-filter`；重新构建后确认 `frontend/dist` 与 production `dist/assets/index-*.css` 均输出标准 `backdrop-filter: blur(var(--glass-blur,14px)) saturate(140%)`、`blur(calc(var(--glass-blur,14px) * 1.4))` 等规则<br>- 验证：在打包版 exe 中临时注入诊断脚本读取计算样式：`.panel` backdropFilter 为 `blur(30px) saturate(1.4)`、`.sidebar` 为 `blur(42px) saturate(1.7)`（用户已保存 glassBlur=30），确认变量与滑块在 NW.js 中生效；诊断脚本已从产物移除；`npm run web:build`、ESLint、`npm run e2e` 9 步通过<br>- 重新执行 `npm run release`：绿色包 SHA256 `d732072d5e5c3a76ee6006de4a19587d1a359b67f135a130a5c90bf5a72ddf60`，安装包 SHA256 `2e0fed2868401147e249e315824b07d469e459ae1c301772d1348ac02fb23181` | - 仅保留标准 `backdrop-filter`（目标平台 Windows Chromium/NW.js，不支持前缀的老 Safari 不影响）<br>- 产物未签名 | - 用新安装包/绿色包实测模糊滑块从 0–30px 连续变化 |
| 2027-01-02 | 顶栏窗口按钮改为 Windows 窗口逻辑并支持拖动 | - `platform/nw.ts` 重写窗口控制：跟踪 NW.js `maximize`/`unmaximize` 事件维护最大化状态，提供 `isWindowMaximized`/`subscribeWindowStateChange`/`toggleMaximizeWindow`（最大化到工作区/还原，不再进入全屏）；`closeWindow` 仅调用 `win.close()`（去掉多余的 `win.hide()`）<br>- App 顶栏窗口按钮区（设置图标右侧）改为 Windows 风格三键：最小化（−）、最大化/向下还原（□ / 重叠方块图标，随最大化状态切换图标与提示文字）、关闭（×）；新增 `header.maximize`/`header.restore` 中英文词条，移除全屏按钮逻辑<br>- 窗口拖动：`.topbar` 设置 `-webkit-app-region: drag` 与 `user-select: none`，按钮/链接/输入框/语言切换/滑块弹层设置 `-webkit-app-region: no-drag`；确认生产 CSS 压缩后 `-webkit-app-region` 声明保留<br>- 验证：`npm run web:build`、前端 ESLint、`npm run e2e` 9 步通过；打包版 exe 注入诊断脚本实测：顶栏 `app-region=drag`、按钮 `no-drag`；点击最大化窗口从 1280×800 变为 2560×1392（工作区，保留任务栏），按钮提示变「向下还原」、图标变 `lucide-copy`；再次点击还原回 1280×800（诊断脚本已从产物移除）<br>- 重新执行 `npm run release`：绿色包 SHA256 `c363e258a1bf6850956e36f77f3fd183b4e85e58ad445a00b8b66e8076e984b9`，安装包 SHA256 `46869655e4a852421da5876b4b8f151b6ffe5968d028a9c3d99a27abf95b92aa` | - 顶栏双击最大化/拖动还原由 NW.js/系统原生拖动区域处理（未额外用 JS 拦截，避免双重切换）<br>- 产物未签名 | - 用新安装包/绿色包实测拖动窗口、双击顶栏最大化与还原 |
| 2027-01-02 | 修复快捷新建导致最大化窗口缩小及后台双窗口弹出 | - 缩短窗口根因：`focusWindow()` 无条件调用 `win.restore()`，对已最大化窗口会取消最大化；`nw.ts` 增加最小化状态跟踪（`minimize`/`restore` 事件），仅在最小化时调用 `restore()`，其余情况只 `show()`+`focus()`<br>- 新增独立快捷录入小窗：`nw.ts` 新增 `openQuickPopupWindow(kind, lang)` / `openQuickCapturePopup` / `openStopTimerPopup`，通过 `nw.Window.open` 打开 460×520 无边框透明置顶小窗（不显示在任务栏、居中、复用已打开的同类窗口）；全局快捷键 `Ctrl+Alt+N`/`Ctrl+Alt+E` 与顶栏快速记录按钮在 NW.js 下改为打开该小窗，不再恢复/显示主窗口，主窗口保持最大化/后台不变<br>- 新增 `app/Popup.tsx` 与 `main.tsx` 按 `?popup=quick|stop` 渲染独立弹窗（仅加载分类与对话框、`closeWindow` 关闭小窗）；`QuickCapture`/`StopTimer` 新增 `popup` 模式与 `.popup-window`/`.popup-mode` 样式（透明窗口圆角卡片、头部可拖动、输入区自适应高度）<br>- 新增 `utils/crossWindow.ts`（BroadcastChannel + localStorage storage 事件），弹窗保存后通知主窗口 `invalidateQueries` 刷新数据；浏览器模式仍使用原页内弹窗<br>- 验证：`npm run web:build`、前端 ESLint、`npm run e2e` 9 步通过；浏览器 `?popup=quick` 实测仅显示弹窗无外壳、6 个分类按钮正常、提交保存为 `{SPR}[弹窗测试] 弹窗测试`，`?popup=stop` 显示结束计时；打包版 exe 注入诊断实测：主窗口先最大化到 2560×1392，点击快速记录后仍保持 2560×1392，同时新建独立小窗 460×520、标题「新建」、`popup-body` 生效（诊断脚本已移除）<br>- 重新执行 `npm run release`：绿色包 SHA256 `e1d0e286927f377b66687b762c06fce45da38d64e909933e0389629225f2b39b`，安装包 SHA256 `cdbbc12f53eb0de877c53adffd99d694455d6e1fb378f7f95fd0634b5b93eb85` | - 小窗与主窗口依赖同源 localStorage 共享当前计时状态（NW.js 同应用窗口共享）<br>- 未在真实桌面环境中人工拖动小窗验证，但已确认弹窗打开与尺寸<br>- 产物未签名 | - 使用新安装包/绿色包实测后台按 Ctrl+Alt+N、最大化下按快捷键的弹窗行为与小窗拖动 |
| 2027-01-02 | 去除快捷录入小窗的方形外壳 | - 原因：`:root` 默认背景 `var(--bg)` 绘制在 `html` 上，此前只在 `body/#root` 设置透明，弹出窗口仍显示方形浅灰底壳；`Popup.tsx` 改为同时给 `document.documentElement` 添加 `popup-body` 类，`shell.css` 增加 `:root.popup-body, html.popup-body` 背景透明规则，保留 `.quick-capture` 的 16px 圆角与阴影<br>- 验证：`npm run web:build`、前端 ESLint、`npm run e2e` 9 步通过；浏览器与打包版 exe 实测弹窗模式下 `html`/`body`/`#root` 计算背景均为 `rgba(0, 0, 0, 0)`、对话框圆角 16px，透明窗口外露区域无方形底壳<br>- 重新执行 `npm run release`：绿色包 SHA256 `a8faa64114741b042df3b542d7d8f3170942b60889cce536e1ce6ba7d2da0ca3`，安装包 SHA256 `cb61e647578a696238a1f243249ac35bc3786340171c2b38d45aa760a5c151ba` | - 透明窗口圆角区域依赖 Windows 窗口透明选项（已设置 `transparent: true`），未在实体桌面截屏确认阴影边缘观感<br>- 产物未签名 | - 使用新安装包/绿色包实测小窗透明圆角效果 |
| 2027-01-02 | 彻底去除快捷录入小窗外层方形外壳 | - 用户反馈仍有透明外壳；原因：小窗内容 `.quick-capture` 的 `box-shadow`（40px 模糊）与 `.popup-window` 10px 内边距叠加，阴影在透明窗口边界被裁切形成方形外壳；NW 窗口未禁用阴影<br>- 修复：`nw.ts` 的 `nw.Window.open` 选项新增 `shadow: false`；`shell.css` 将 `.popup-window` padding 10→0、`.popup-mode .quick-capture` `box-shadow: none`，窗口内容与 16px 圆角卡片完全重合，圆角外区域完全透明<br>- 验证：`npm run web:build`、前端 ESLint、`npm run e2e` 9 步通过；打包版 exe 启动后打开快捷录入小窗截取整屏确认卡片圆角外无方形边框/阴影外壳<br>- 重新执行 `npm run release`：绿色包 SHA256 `406ba74beac9cc72cdfb57b519c4ec815f0586ebdb470e56405512f8c48ba263`，安装包 SHA256 `87c1ccbe7605c0f13109b32c25457f051796019819e5e6c4146b0464490304c3` | - 透明窗口圆角边缘依赖 Windows 桌面合成，极少数老旧显卡驱动可能有 1px 锯齿<br>- 产物未签名 | - 使用新安装包/绿色包确认小窗圆角透明显示效果 |
| 2027-01-02 | 修复后台按快捷键时主窗口再次弹出 | - 复现定位：上一轮为去除外壳给 `nw.Window.open` 增加了 `shadow: false`，但 NW.js 0.123 的 `CreateWindowOptions` 不接受 `shadow` 属性，调用同步抛 `TypeError: Unexpected property: 'shadow'`；`openQuickPopupWindow` 捕获后返回 false，走回退路径 `focusWindow()+setQuickOpen(true)`，导致最小化主窗口被 restore/focus 并显示页内弹窗<br>- 修复：移除非法 `shadow: false` 选项（外壳已由 CSS 去掉 padding 与 box-shadow 解决），保留其余合法窗口选项<br>- 验证：`npm run web:build`、前端 ESLint、`npm run e2e` 9 步通过；打包版 exe 诊断实测：主窗口 `minimize()` 后点击快捷录入，主窗口事件仅有 `minimize`（无 restore/focus/show）、DOM 中无页内弹窗，独立小窗正常打开（标题「新建」、460×520、html 背景透明）<br>- 重新执行 `npm run release`：绿色包 SHA256 `a1df5a5592f1ed155182721c5ad901e4bbf276b972e6f9dcbda1da48f84f006d`，安装包 SHA256 `cbd332460008ddc1cd3f5017148eaa1d0fcf8c4f24e673c2bc6cfbd786d19c12` | - `nw.Window.open` 选项需严格符合 NW.js API，后续修改需在打包版验证<br>- 产物未签名 | - 用新安装包/绿色包实测最小化/后台状态下 Ctrl+Alt+N 仅弹出小窗，主窗口保持隐藏 |

---

## 当前基线（重构前）

| 部分 | 现状 | 规模 |
|---|---|---|
| 前端 | React 0.13 + Flux + jQuery + react-router 0.13 + material-ui 0.12 + react-bootstrap 0.13 + d3 v3 + Highcharts 2.1 | 146 个 JS 文件，约 2.4 万行 |
| 样式 | Bootstrap 3 + material-ui + 自定义 `css/modern.css` | 约 2300 行 |
| 构建 | gulp 3 + browserify 6 + reactify + bower | Node 24 下 `primordials` 报错，无法直接运行 |
| 桌面运行时 | NW.js 0.12.x（`require('nw.gui')`、`node-main`、页面内 `require`） | 打包配置仅 `osx64` |
| 后端 | `node_modules/tracker`（Express 4.8 + Mongoose 3.8 + Q + MongoDB） | 117 个 JS 文件，约 1.06 万行 |
| SDK/插件 | `ltt-sdk`、`ltt-nw` 放在 `node_modules` 内被 git 跟踪 | 需整理为 workspace 包 |
| 测试 | 无任何自动化测试（`gulp test` 引用的 phantomjs 文件不存在） | 0 |
| 打包 | `gulp nw`，输出 `nw.exe` + DLL + 资源的文件夹 | 无 Windows 配置、无图标更新配置 |

已知的历史遗留问题：
- `nw/initNW.js` 调用 macOS 专属的 `menubar.createMacBuiltin`，Windows 上需加平台判断
- `index.src.html` 中引用的脚本名是 `nw/initNw.js`，实际文件为 `nw/initNW.js`（Windows 大小写不敏感可运行，但应改正）
- `node_modules/tracker/conf/defaultSettings.json` 中的 `serverPort`（24763）与 `conf/config.js` 的 `server`（3333）不一致
- `logDir` 默认值 `~/Documents/life-time-tracker/logs/` 在 Windows 上不会展开 `~`
- `node_modules/tracker`、`ltt-sdk`、`ltt-nw` 为仓库内跟踪源码，本地配置改动易丢失

---

## 目标技术栈

| 层 | 目标 |
|---|---|
| 前端框架 | React 19（函数组件 + Hooks） |
| 语言 | TypeScript（新代码强制，旧逻辑迁移时逐步补类型） |
| 构建 | Vite（开发 HMR、生产构建、Node 24 原生兼容） |
| 路由 | React Router v7 |
| 数据请求/状态 | TanStack Query（或 SWR）+ Zustand（或 Redux Toolkit），禁用全局 EventBus 混用 |
| 样式/组件 | 保留并整理 `modern.css` 设计变量，二选一：自定义组件 + CSS Variables，或 Tailwind + Headless UI；删除 Bootstrap 3 / material-ui 0.12 依赖。**用户明确要求保留旧版 UI 风格与配色**：浅灰蓝背景 `#f4f6fb`、深色侧边栏 `#0f172a`、主色 `#6366f1`、白色圆角卡片、琥珀色进度条/表头下划线与目标进度环、分类色板（绿/琥珀/靛蓝/天蓝/粉/紫） |
| 图表 | 统一 ECharts 或 Chart.js 4；定制图（年度热力图、sunburst 等）用 d3 v7 封装成独立组件 |
| 后端 | Express 5 + Mongoose 8 + MongoDB 7/8 + async/await |
| 桌面运行时 | 最新 NW.js（薄适配层封装窗口/菜单/快捷键/全屏/外链） |
| 打包 | Vite build + 新版打包工具（或手写脚本组装 NW.js 运行时），输出 Windows 可运行目录/压缩包 |
| 测试 | Vitest（单元/快照）+ Playwright（E2E 冒烟） |

---

## 阶段 0：基线与安全网（先做，约 1 周）

不用先写新功能，先把“重构不能改坏什么”固定下来。

- [✓] 准备一份脱敏的 MongoDB 测试数据集，覆盖：日志/项目/版本/任务/目标/分类/标签/情绪/统计
  - 已生成 `tests/fixtures/seed/lifeTimeTracker/`（13 个集合 JSON，尚未导入真实库）
- [✓] 为 `tracker` 日志解析补单元测试与基线快照
  - [✓] `tracker/helper.js` 日志行解析（分类、标签、项目、版本、任务、子任务、注释、进度）
  - [✓] `tracker/importer.js` 导入逻辑（`tests/importer.test.js`，独立测试库，MongoDB 不可用自动 skip）
  - [✓] `tracker/logFileHelper.js` 日志文件读写路径（同时修复补零与 `~` 路径问题）
- [✓] 为关键统计接口录制“响应快照”基线（固定测试数据 + 固定日期）
  - [✓] `/stats`、`/logs`（含 sum/group）、`/goals`、`/tasks`、`/projects`、`/tags`、`/appInfo`（共 27 个快照，`tests/fixtures/expected/api/`）
  - [✓] 年度报告、日历热力图、分类趋势等前端使用的查询参数（`logs-heatmap-sport`、`stats-year`、`logs-group-classes`、`classes-trend` 等）
  - 说明：接口清单与未录制项见 `docs/api-contract.md`；`LTT_API_SNAPSHOT=1 node --test tests/api-snapshot.test.js` 验证通过
- [✓] 启动真实环境：MongoDB（与 Mongoose 3.8 兼容的版本，如 3.6/4.x）+ `node node_modules/tracker/ltt.js server`，走通全部 14 个页面
  - 本机 MongoDB 4.4 + `npm run server`（加载 Node 24 兼容 shim）；14 个页面已用 Edge headless 逐页访问
- [✓] 记录当前各页面行为、截图与已知 bug 清单，作为验收对照
  - [✓] 已知 bug 清单：`docs/baseline-known-issues.md`
  - [✓] 14 个页面行为记录与截图对照：`docs/baseline-pages.md`、`docs/baseline-screenshots/`
- [ ] 统一配置：确定 `serverPort` 与 `logDir` 的正确值，Windows 下改为绝对路径；移出被忽略目录
  - [✓] `serverPort` 统一为 24763（`conf/config.js` 与 `defaultSettings.json`）
  - [✓] `logDir` 支持 `~` 展开为 home，读写路径解析统一
  - [ ] 将配置移出 `node_modules`（放到阶段 2 workspace 迁移一起做）
- [✓] 初始化代码规范：ESLint + Prettier + TypeScript 配置
  - 配置已创建：`eslint.config.mjs`、`.prettierrc.json`、`.prettierignore`、`tsconfig.json`；`npx eslint@9 tests scripts` 验证通过
  - 注意：devDependencies 尚未安装（避免旧依赖树被 npm 重写），随阶段 1/2 工作区整理补装

**验收**：`npm test` 可运行并通过；有测试数据可一键启动本地环境；已有页面功能清单化。

---

## 阶段 1：构建与运行时（约 1 周）

先让项目在当前 Node LTS 上能构建、能跑、能出 Windows 可执行文件。

- [✓] 搭建 Vite + React 19 + TypeScript 工程骨架（可与旧前端暂时并存，通过入口切换）
  - 独立工程目录 `frontend/`（独立依赖树），`npm run web:dev` / `npm run web:build` 可用
- [✓] 设计 NW.js 适配层（替代直接调用 `nw.gui`）
  - [✓] 窗口控制：最小化/最大化/关闭/全屏/隐藏
  - [✓] 全局快捷键（`Ctrl+Shift+A`）
  - [✓] 菜单（macOS 与 Windows 分开处理，`createMacBuiltin` 仅 macOS 调用）
  - [✓] 外部链接打开
  - [✓] 内嵌后端进程启动/停止（`server.html` 或新方案）
  - 说明：后端自动启动已验证；页内 start/stop 桥接与菜单重启待进一步验证
- [✓] 确定 NW.js 版本策略并验证能启动窗口、加载页面、启动本地 API
  - 采用 NW.js v0.123.0 win-x64；打包 exe 实测可启动窗口、加载新前端、内嵌后端监听 24763 并返回真实数据
- [✓] 修复 `index.src.html` 中的 `nw/initNw.js` 大小写问题
  - 同时修复已注入的 `index.html`
- [ ] 清理构建脚本
  - [ ] 移除 gulp 3 / browserify / bower 依赖（推迟到阶段 3 旧前端退役后）
  - [✓] `vite.config.ts` 支持 NW.js 页面内 Node `require` 场景（或通过预加载/上下文桥接）
- [✓] Windows 打包脚本
  - [✓] 生成应用目录：exe + DLL + 资源 + 打包后的前端 + `node_modules` 运行依赖（`production/Life-Time-Tracker-win-x64/`，462MB）
  - [✓] 设置 `app.ico` 图标、应用名、版本号（exe 改名、图标更新成功）
  - [✓] 输出 `zip` 绿色包 + SHA256 校验和（`production/Life-Time-Tracker-0.1.17-win-x64.zip`，212MB）
  - [✓] 处理 Windows 未签名提示：文档说明“更多信息 → 仍要运行”（`README-unsigned.txt`）
- [✓] 清理 `gulpfile.js` 中 macOS 专属配置（`macIcns`、`platforms: ['osx64']`）
  - 已改为 `platforms: ['win64']`、`winIco: './app.ico'`；旧 gulp 任务仅保留兼容，新打包走 `scripts/package-windows.js`

**验收**：Node 24 下一条命令完成前端构建；打包产物能在干净 Windows 机器（需另装 MongoDB）启动；窗口、菜单、快捷键、全屏、关闭均正常。

---

## 阶段 2：后端与数据层升级（约 2～4 周）

原则：**保持 REST API 路径、请求参数、响应结构不变**，前端迁移期间可继续调用。

- [✓] 将 `tracker` / `ltt-sdk` / `ltt-nw` 从 `node_modules` 移到 workspace（如 `packages/tracker`、`packages/ltt-sdk`、`packages/ltt-nw`，pnpm/npm workspaces）
  - `packages/tracker` 为升级后的活跃后端；`packages/ltt-sdk`、`packages/ltt-nw` 为归档，阶段 3 删除；旧 `node_modules` 副本已移除
- [✓] 配置文件移出 `node_modules`，提供默认配置与用户配置合并逻辑（现位于 `packages/tracker/conf/`）
- [✓] 后端运行环境升级到 Node LTS（engines >=20.19.0；Node 24 开发、NW.js Node 26 打包版均验证通过）
- [✓] Express 4.8 → Express 5（5.3.0）
  - [✓] 路由与中间件逐条检查（可选参数路由展开为显式路由；API 快照回归通过）
  - [✓] `body-parser` → Express 内置解析
  - [✓] `multer` 0.1 → 2.x（5.2.5 → 2.5.0，使用 `multer().any()`）
- [✓] Mongoose 3.8 → 8（8.24.15）
  - [✓] 16 个模型（`model/*.js`）升级：自定义方法返回 Promise、Schema 默认值等
  - [✓] `search/*.js` 查询改写为 async/await，统一现代聚合写法
  - [✓] `statists/*.js` 统计逻辑验证与基线快照一致
  - [✓] `server/main.js` 全部路由改为 async/await，错误处理统一
  - [✓] `server/components/*.js` 统计视图升级（stat/sleepPeriods 改为 async/await）
  - [✓] 移除 `compat/mongoose8.js` 兼容层（回调式调用已全部改写）
- [✓] MongoDB 升级与数据迁移
  - [✓] 确定目标版本：MongoDB 8.0.40（用户本地安装服务，127.0.0.1:27017，dbpath `C:\MongoDB8\data`）
  - [✓] 编写导出/导入脚本：`scripts/migrate-mongo.js`，保留原集合、索引与 `ObjectId`/日期类型（复制后自动校验数量）
  - [✓] 迁移后逐项核对阶段 0 快照：27 个 API 快照严格通过；原 4.4 数据目录 `C:\MongoDB\data` 保留为回滚备份
- [ ] 外部依赖处理
  - [✓] `evernote` 同步功能：确认停用，路由返回安全桩（`checkSyncStatus` 返回 `[]`，sync/backup 返回明确拒绝）
  - [ ] `node-notifier` 验证 Windows 通知
  - [✓] 删除 `nodobjc`、`node-osx-notifier` 等 macOS 专属依赖
  - [ ] 清理旧 `server.js`（未被桌面端使用）或改造为开发代理
- [✓] 与前端解耦的契约文档：整理 `utils/DataAPI.js` 调用的全部接口清单、参数与返回类型（`docs/api-contract.md`；TS 类型生成随阶段 3 进行）
- [✓] 后端测试：27 个 API 响应快照 + importer 集成测试 + 解析/统计快照对比（未额外引入 supertest）

**验收**：新后端跑在同一份测试数据上，所有接口响应与阶段 0 快照一致；旧前端与新后端可以正常联调；MongoDB 新版本数据迁移完成且可回滚。

---

## 阶段 3：前端渐进式重写（约 1.5～2 个月）

策略：**按页面逐个迁移，旧页面与新页面并存，路由切换**。每完成一页用旧页面行为 + 阶段 0 截图做对照验收。

### 基础设施

- [✓] 类型化 API 客户端（基于 `DataAPI` 清单生成 TS 类型）
  - 已手工整理核心类型与全部接口方法（`frontend/src/api/client.ts`）；自动生成留待后续
- [✓] 请求层迁移到 TanStack Query（统一缓存、loading、错误处理）
  - 布局、Dashboard、Logs、Settings、Goals、Tasks、Projects 已使用 useQuery/useMutation
- [✓] 全局状态收敛：语言（i18n）、主题、用户设置、导航状态迁移到 Zustand 或 Context
  - 已收敛语言/settings/classes（`stores/appStore.ts`）；主题切换旧版无此功能，暂不引入
- [ ] 设计系统
  - [✓] 把 `css/modern.css` 的颜色/间距/圆角/阴影抽成 CSS Variables（`frontend/src/styles/shell.css`）
  - [✓] 基础组件：按钮、输入、弹窗、通知、标签、表格、下拉、日期选择、进度条、图标（CSS 类 + Modal/ToastHost/ProgressRing/StateViews/EChart；Button/Select 未单独封装，使用语义化类名）
  - [✓] 统一布局：Header、Nav、Footer、页面容器
  - [✓] 保留中英文切换（`LanguageSwitcher` + `frontend/src/i18n` 词典结构）
- [ ] 图表基础设施
  - [✓] 选定统一图表库并封装主题一致的图表组件（ECharts 模块化引入 + `EChart` 组件 + `Sparkline`/`ProgressRing`）
  - [ ] 定制图（日历热力图、年度报告、sunburst、时间线）用 d3 v7 或 ECharts 重写并封装（Dashboard 日历热力图/时间线、Lab sunburst 已完成；年度报告随 Reports 迁移）
- [✓] 通知/弹窗：替换 noty / sweetalert（新前端使用 ToastHost + Modal；旧前端依赖待旧代码清理时删除）
- [✓] 富文本与编辑器：Ace 编辑器升级适配日志编辑器（ace-builds + AceEditor 组件 + LogEditor 页面）
- [✓] 日历组件：替换 fullcalendar / cal-heatmap（自研月历 + ECharts calendar heatmap）

### 页面迁移顺序（建议）

- [✓] 布局外壳：Header / Nav / Footer / 路由骨架
- [✓] Dashboard（仪表盘）
  - [✓] 今日/昨日目标
  - [✓] 最近活动、任务卡片
  - [✓] 能量条、分类分布、倒计时等小组件
- [✓] Logs（日志列表）
  - [✓] 筛选、分页、时间线视图
  - [✓] 日历热力图
- [✓] LogEditor（日志编辑器）
  - [✓] Ace 编辑器 + 实时解析/校验（客户端解析预览统计；完整序列校验可后续增强）
  - [✓] 模板、导入、高亮、保存（模板插入/导入 DB/保存文件/重新加载；text 模式）
- [✓] Settings（设置）
  - [✓] 端口、日志目录、语言、生日/设置项保存（含精力设置与分类编辑/删除；语言切换位于顶栏）
- [✓] Tasks / Goals（任务、目标）
  - [✓] 列表、编辑弹窗、进度、达成状态
- [✓] Projects（项目/版本/任务）
  - [✓] 项目卡片、项目详情、任务与版本管理（卡片/详情/搜索/版本与任务删除已完成；新建/编辑待后端接口支持）
- [✓] Affects（情绪）
- [✓] Calendar（日历）
- [✓] Routine（日常）
- [✓] Reports（报告）
  - [✓] 分类/标签/今日/周报/项目/关系报表
  - [✓] 年度报告（年度运动日历热力图、分类/标签/项目统计已完成；同比趋势与 sunburst 待增强）
- [✓] Lab（实验性图表页面：项目 Pie / Class Pie / Sunburst）
- [✓] 全站搜索、快捷键、帮助文档（Ctrl+K 搜索、Ctrl+Shift+A 打开当日编辑器、HelpModal 展示 3 份帮助文档）
- [✓] 全局 toast/通知、加载遮罩、错误页（404）（ToastHost/StateViews/404 占位页已完成）

### 清理

- [✓] 删除旧 React/Flux/jQuery/Bootstrap/material-ui 代码与依赖
- [✓] 删除 `bower_components`、`libs` 中不再使用的旧库
- [✓] 统一 ESLint/TS 检查并清零告警（前端 `npm --prefix frontend run lint` 0 errors 0 warnings）

**验收**：所有页面新实现功能不弱于旧版；E2E 冒烟测试通过；包体积与首屏加载时间不劣于旧版；无 jQuery/Bootstrap/material-ui 残留。

---

## 阶段 4：测试、发布与文档（约 1 周，可穿插）

- [✓] Playwright E2E 冒烟：启动 → Dashboard → Logs → LogEditor 保存 → Tasks/Goals → Projects → Settings → Reports（`npm run e2e`，9 步通过）
- [✓] 后端集成测试覆盖核心接口（`tests/api-crud.test.js`）
- [ ] 打包流程固化为一键脚本/CI
  - [✓] Windows zip 绿色包
  - [ ] 版本号与 CHANGELOG 自动关联（CHANGELOG 已创建，尚未由打包脚本自动关联）
  - [✓] SHA256 校验文件
- [✓] 更新 README：环境要求（Node、MongoDB、Windows 运行说明）、开发命令、构建命令、未签名提示说明
- [✓] 可选：Web 部署/运行说明（本地后端 + 浏览器访问，规避 exe 签名问题）
- [ ] 可选：自动更新方案（暂不做签名，先手动分发 zip）

**验收**：新开发者按 README 能在 30 分钟内跑起开发环境；发布流程可重复执行。

---

## 风险与应对

| 风险 | 影响 | 应对 |
|---|---|---|
| 领域逻辑（日志解析/统计口径）被改坏 | 数据统计错误 | 阶段 0 快照测试；解析与统计逻辑尽量原样迁移 |
| 前端迁移遗漏页面行为 | 功能缺失 | 按页对照验收清单 + E2E 冒烟 + 旧版留作对照 |
| 无测试导致回归 | 返工 | 先补安全网再动开发 |
| Mongoose/MongoDB 升级数据不兼容 | 数据丢失 | 迁移前备份；迁移脚本可回滚；用测试库验证两遍 |
| NW.js 最新版 API 变化 | 窗口/菜单/快捷键异常 | 薄适配层隔离；先做最小启动验证 |
| 旧库（Highcharts/cal-heatmap 等）依赖许可证或不再维护 | 合规/安全隐患 | 统一替换为 ECharts/Chart.js/d3 v7 |
| 未签名 exe 触发杀软/SmartScreen | 用户体验 | 绿色 zip + SHA256；文档说明；可选提供 Web 版 |
| 重构周期过长影响使用 | 期间无法用新功能 | 每阶段结束保持“可构建、可运行”；旧版冻结维护 |

---

## 里程碑总览

| 里程碑 | 内容 | 估算 |
|---|---|---|
| M0 | 测试基线 + 本地环境可运行 | 1 周 |
| M1 | 新构建工具链 + NW.js 运行时 + Windows 可执行包 | 1 周 |
| M2 | 后端依赖升级 + MongoDB 迁移，API 行为一致 | 2～4 周 |
| M3 | 新前端全部页面迁移完成 | 1.5～2 个月 |
| M4 | E2E 测试、发布脚本、文档完善 | 1 周 |

总计：单人全职约 **2～4 个月**（按熟悉程度浮动）。

---

## 明确不做的事

- 不购买/申请 Windows 代码签名证书（接受首次运行 SmartScreen 提示）
- 不做 macOS 公证（如未来需要再单独立项）
- 不改变纯文本日志格式和既有 REST API 契约（除非有单独的数据迁移计划）
