# 基线测试说明（阶段 0）

本目录是现代化重构的安全网，用于约束 `packages/tracker` 日志解析、日志文件读写与日统计结果在重构过程中不被改坏。

## 运行

```bash
npm test
# 等价于
node --test tests/*.test.js
```

依赖 Node 内置 `node:test`，无需安装额外测试依赖（Node 18+；当前环境 Node 24）。

## 目录结构

```
tests/
├── helper.test.js                 # helper.getLogs 解析结果与基线快照
├── logfile-scanner-stats.test.js  # logFileHelper 读写、scanner 扫描、day.overview 统计
├── fixtures/
│   ├── logs/2015-08-01.md         # 脱敏样例日志（覆盖分类/标签/项目/版本/任务/子任务/人员/标志/跨天/预估时长）
│   ├── expected/
│   │   ├── helper.getLogs.2015-08-01.json  # 解析结果快照
│   │   └── day-overview.2015-08-01.json    # 日概览统计快照
│   └── seed/lifeTimeTracker/      # 脱敏 MongoDB 测试数据（按集合分文件）
└── README.md
```

## 更新快照的原则

只有在**确认行为变化是有意修改**时才更新 `tests/fixtures/expected/*.json`，并在提交说明与 `REFACTOR_PLAN.md` 进度记录中写明原因。解析器或统计口径重构时，应先用新实现跑测试，确认差异可解释后再更新快照。

## 已补充（MongoDB 4.4 可用后）

- `tests/importer.test.js`：使用 `packages/tracker` 的 Mongoose 8 连接独立测试库 `lifeTimeTracker_test`，导入样例日志并校验 logs/projects/tasks/classes/tags/peoples/versions 数量与字段，结束后清空测试库；MongoDB 不可用时自动 skip。
- `tests/fixtures/expected/api/*.json`：由 `node scripts/record-api-snapshots.js` 录制的关键接口响应快照（含 manifest）。
- `tests/api-snapshot.test.js`：默认 skip；在 tracker 服务运行时用 `LTT_API_SNAPSHOT=1 npm test` 对比快照（`achieve-goal` 因写入状态跳过严格对比）。

## 本地真实环境启动

```bash
# 1. 确保 MongoDB 已启动（本机为 MongoDB 8.0.40 服务，127.0.0.1:27017，dbpath `C:\MongoDB8\data`）
# 2. 启动升级后的 tracker 服务（Express 5 + Mongoose 8）
npm run server
# 3. 浏览器访问 http://localhost:24763/index.html
# 4. 重新录制快照/截图（可选）
npm run snapshots:api
npm run screenshots:baseline
```

接口与参数详见 `docs/api-contract.md`，14 个页面基线见 `docs/baseline-pages.md`。


## 数据库迁移

`scripts/migrate-mongo.js` 可将指定数据库的集合（文档 + 非 _id 索引）从旧实例复制到新实例，保留 ObjectId/Date 类型：

```bash
node scripts/migrate-mongo.js --from mongodb://127.0.0.1:27019 --to mongodb://127.0.0.1:27017 --db lifeTimeTracker [--overwrite] [--dry-run]
```
