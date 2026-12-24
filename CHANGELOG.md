# Changelog

## 0.1.17 (2026-12-24)

### 现代化重构
- 新前端：React 19 + TypeScript + Vite + React Router 7 + TanStack Query + Zustand + ECharts + Ace，14 个业务页面全部迁移并保留旧版视觉风格与配色
- 新后端：Express 5.3 + Mongoose 8.24，全量回调改写为 async/await，移除兼容层；修复 /tasks、/wakeAndSleep、/checkSyncStatus、/achieveGoal 等接口问题
- 数据层：支持 MongoDB 8.0（已从 4.4 迁移测试数据），新增迁移脚本 scripts/migrate-mongo.js
- 打包：NW.js v0.123.0 Windows x64 应用与 zip/SHA256 产物（未签名说明见 README）
- 测试：基线单元测试（解析/导入/文件）、27 个 API 响应快照、后端 CRUD 集成测试、前端冒烟与 Playwright 交互 E2E
- 清理：删除旧 React/Flux/jQuery/Bootstrap/material-ui 前端代码与旧构建工具链
