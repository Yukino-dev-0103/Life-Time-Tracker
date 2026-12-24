# Life Time Tracker

个人时间统计与可视化工具，基于纯文本日志记录时间，提供仪表盘、日志管理、项目/任务/目标、报表与年度分析等功能。

## 环境要求

- Node.js 24+（开发与构建）
- MongoDB 8.x 服务（默认 `127.0.0.1:27017`，数据库名 `lifeTimeTracker`）
- Windows 10/11 x64（当前打包目标为 Windows；NW.js 运行时 v0.123.0）

## 目录结构

```
frontend/          新前端（React 19 + TypeScript + Vite + TanStack Query + ECharts + Ace）
packages/tracker/  后端服务（Express 5 + Mongoose 8）
packaging/         NW.js 应用清单与内嵌后端入口
scripts/           冒烟测试、API 快照录制、MongoDB 迁移、Windows 打包脚本
tests/             基线单元测试与 API 响应快照
docs/              契约、已知问题、基线截图、旧版 README 归档（docs/legacy-README.md）
production/        打包输出（gitignore）
```

## 快速开始

```bash
# 1. 确认 MongoDB 8 服务已启动
# 2. 启动后端 API（http://localhost:24763）
npm run server

# 3. 启动新前端开发服务器（http://localhost:5173）
npm run web:dev
```

浏览器访问 `http://localhost:5173`，Vite 会把 `/api/*` 代理到本机 tracker 后端。

## 常用命令

| 命令 | 说明 |
|---|---|
| `npm test` | 运行后端解析/导入/文件基线测试 |
| `LTT_API_SNAPSHOT=1 node --test tests/api-snapshot.test.js` | 对运行中的后端做 API 快照回归（需先 `npm run server`） |
| `npm run web:build` | 新前端类型检查 + Vite 生产构建 |
| `npm run package:win` | 构建新前端并打包 Windows NW.js 应用与 zip（输出到 `production/`） |
| `npm run build:installer` | 用 Inno Setup 将已打包目录封装为单个安装程序 exe（需安装 Inno Setup 6 或设置 `ISCC_PATH`） |
| `npm run release` | 依次执行 `package:win` 与 `build:installer`，一键生成绿色包 + 安装包 |
| `npm run smoke:frontend` | 用 Edge headless 逐页冒烟检查新前端（需后端与前端服务运行） |
| `npm run e2e` | Playwright 交互式 E2E（Dashboard/Logs/LogEditor 保存/Goals CRUD/Tasks/Projects/Settings/Reports；需后端与前端服务运行） |
| `npm --prefix frontend run lint` | 前端 ESLint 检查 |
| `npm --prefix frontend run format` | 前端 Prettier 格式化 |
| `node scripts/migrate-mongo.js --from <uri> --to <uri> --db lifeTimeTracker` | 跨 MongoDB 实例复制数据库（保留 BSON 类型与索引） |

## 打包与未签名说明

`npm run package:win` 输出：

- `production/Life-Time-Tracker-win-x64/`（可运行目录）
- `production/Life-Time-Tracker-0.1.17-win-x64.zip` 及 `.sha256`

`npm run build:installer` 输出：

- `production/Life-Time-Tracker-Setup-0.1.17-win-x64.exe`（单文件安装程序，默认按当前用户安装到 `%LocalAppData%\Programs\Life Time Tracker`，创建桌面/开始菜单快捷方式并自带卸载器）
- 同名 `.sha256` 校验文件

应用**未进行代码签名**：首次运行可能被 Windows SmartScreen 提示“未知发布者”，请点击“更多信息 → 仍要运行”。运行前需要本机已启动 MongoDB 8 服务。

## Web 运行方式（免安装 exe）

可把新前端作为 Web 页面运行，规避未签名 exe 提示：

```bash
npm run server                                  # 本地后端 API
npm --prefix frontend run build                 # 构建 frontend/dist
npx serve frontend/dist                         # 任意静态服务器托管前端
```

若静态服务器与后端不同源，请在构建前设置 `VITE_API_BASE=http://localhost:24763`（或在启动脚本中注入对应环境变量），使前端直接请求本机后端。

## 日志格式

日志为每日 Markdown 文本（`{分类}`、`[标签]`、`<项目>`、`$版本$`、`(任务)`、`#子任务#`、`` `标志` ``、`!(预估时长)`）。完整说明见帮助文档（应用内顶栏帮助按钮）或旧版 README 归档 `docs/legacy-README.md`。
