# 14 个页面基线记录（阶段 0）

- 采集环境：Windows 11 + Edge headless（1280×800）+ 真实 tracker 服务（`http://localhost:24763`）+ MongoDB 4.4
- 测试日期：日志数据固定为 `2015-08-01`（`tests/fixtures/logs/2015-08-01.md` 导入）
- 截图目录：`docs/baseline-screenshots/`（含 `manifest.json`，记录每页控制台错误与渲染摘要）
- 复现命令：`node scripts/capture-baseline-pages.js`（需要 tracker 服务与 MongoDB 运行中）

| # | 页面 | 路由 | 截图 | 基线结果 | 控制台错误 |
|---|---|---|---|---|---|
| 1 | 仪表盘 Dashboard | `/dashboard` | `dashboard.png` | 正常渲染；分类统计显示当前日（无数据）的数据，时间线显示 2015-08-01 导入日志 | 1 条：`favicon.ico` 404 |
| 2 | 报告 Reports | `/reports/overview` | `reports.png` | 框架与左侧报表导航正常；默认日期为当天、无数据；图表初始化失败导致内容空白 | 1 条：Chart.js `Cannot read properties of undefined (reading 'labels')`（Radar 图） |
| 3 | 日志 Logs | `/logs` | `logs.png` | 筛选器正常渲染；默认时间范围是当前年，2015 数据不在范围内 | 无 |
| 4 | 项目 Projects | `/projects` | `projects.png` | 正常显示 5 个项目卡片与任务区域 | 无 |
| 5 | 项目管理 ProjectManage | `/projectManage` | `project-manage.png` | 底部统计显示 5 项目 / 6 任务 / 12 日志 / 4h41min；主体区域仅显示统计骨架 | 无 |
| 6 | 日志编辑器 LogEditor | `/logEditor/2015-08-01` | `log-editor.png` | 正常加载 2015-08-01 日志内容、任务数 2、总时长 4h41min | 无 |
| 7 | 情绪 Affects | `/affects` | `affects.png` | 正常渲染情绪管理、新建记录按钮、情绪走势图 | 无 |
| 8 | 目标 Goals | `/goals` | `goals.png` | 正常显示 2 个目标（Reading 30 min / day、Exercise 5h / week） | 无 |
| 9 | 日历 Calendar | `/calendar` | `calendar.png` | 正常显示当前周（2026-12-20 ~ 12-26）视图 | 无 |
| 10 | 日常 Routine | `/routine` | `routine.png` | 页面主体仅显示统计骨架，无 routine 数据（基线数据为空） | 无 |
| 11 | 实验室 Lab | `/lab` | `lab.png` | 正常显示入口：多日 Pie 图 / 生活 Class 图 / Sunburst 图 | 无 |
| 12 | 日志检查 LogCheck | `/logCheck` | `log-check.png` | 页面显示“开始”入口，无数据时为空态 | 无 |
| 13 | 设置 Settings | `/settings` | `settings.png` | 正常显示应用设置 / 精力设置 / 分类设置 / 基础设置表单 | 无 |
| 14 | 404 | `/this-route-does-not-exist` | `page-404.png` | 正常显示 404 页面 | 无 |

## 已知页面问题（基线）

- 报告总览页：Chart.js 1.x Radar 图在默认日期无数据时报 `labels` 读取错误，导致整页内容未渲染。
- 仪表盘请求 `/favicon.ico` 404（无 favicon 资源）。
- 项目/任务浮层依赖的 `/tasks?list=true` 与 `/tasks`（不带筛选）返回 500，详见 `docs/baseline-known-issues.md`。
- 页面默认日期基于当前日期（2026-12-24），基线测试数据是 2015-08-01，因此部分页面显示空状态属于数据范围差异，不是崩溃。
