# Life Time Tracker 新前端（Stage 1 骨架）

React 19 + TypeScript + Vite + React Router + TanStack Query 的新前端工程，与根目录旧版前端暂时并存。

## 开发

```bash
# 在仓库根目录
npm run web:dev        # 等价于 npm --prefix frontend run dev，访问 http://localhost:5173
```

开发服务器会把 `/api/*` 代理到本机 tracker 服务 `http://127.0.0.1:24763`。
启动 tracker 服务（沿用旧后端 + Node 24 兼容 shim）：

```bash
npm run server
```

## 构建与打包

```bash
npm run web:build      # 类型检查 + Vite 构建到 frontend/dist
npm run package:win    # 构建前端并组装 Windows NW.js 应用与 zip（输出到 production/）
```

打包脚本 `scripts/package-windows.js` 会：
- 下载/复用缓存的 NW.js runtime（默认 v0.123.0，缓存目录 `cache/nwjs/`）
- 组装 `production/Life-Time-Tracker-win-x64/`：改名后的 `Life-Time-Tracker.exe`、`dist/`、`backend/entry.js`、`node_modules` 后端运行时依赖
- 通过 `packaging/backend-entry.js`（NW.js `node-main`）加载 `packages/tracker/start.js` 内嵌启动 tracker API 服务（默认端口 24763）
- 更新 exe 图标（`app.ico`），输出 `production/Life-Time-Tracker-<version>-win-x64.zip` 及 `.sha256`
- 保留常见语言 locale，移除其余 locale 以减小体积
- 未签名，附带 `README-unsigned.txt` 说明 SmartScreen 提示

## 平台适配层

`src/platform/nw.ts` 封装所有 NW.js API（窗口控制、菜单、全局快捷键、外链、全屏、内嵌后端控制），浏览器模式自动降级。

## 当前状态

阶段 1 骨架：已完成布局外壳、路由、Dashboard 占位页（读取真实 `/appInfo`、`/settings`、`/classes`），其余页面为占位路由，业务迁移在阶段 3 进行。
