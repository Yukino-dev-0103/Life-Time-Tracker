# 脱敏测试数据集

用于阶段 0 接口基线快照与阶段 2 数据迁移验证的固定测试数据，所有名称/链接/人员均为虚构。

- 日期基准：2015-08-01（对应 `tests/fixtures/logs/2015-08-01.md`）
- 文件按 MongoDB 集合名分文件，每文件为 JSON 数组，可用 mongoimport / 自写 seed 脚本导入到独立测试库（如 `lifeTimeTracker_test`），不要导入开发/生产库。
- 当前环境未安装 MongoDB，因此真实接口响应快照尚未录制；待 MongoDB 可用后补充 `tests/fixtures/expected/api-*.json`。
