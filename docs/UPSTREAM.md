# 上游同步

上游：[`DeusData/codebase-memory-mcp`](https://github.com/DeusData/codebase-memory-mcp)（`main`），只追蹤、不推送。

1. `git fetch upstream main --tags`（只跟發行版，見 [`DECISIONS.md`](DECISIONS.md) 2026-12-27）
2. `python tools/check_upstream_updates.py --strict`：列出未審查的 commit、PR、issue（各有獨立基準線，`tools/upstream_baseline.json`）。
3. `git merge-tree --write-tree --merge-base=<reviewed_through> origin/main <新版 tag>` 三方合併，逐段解衝突；推到 `ci/**` 分支跑 Windows C 測試。
4. `pwsh -NoProfile -File tools\dev_check.ps1`
5. 記入 [`DECISIONS.md`](DECISIONS.md)，驗證後更新 `tools/upstream_baseline.json`。
6. 檢查 [`DECISIONS.md`](DECISIONS.md) 中「暫停」的 workflow：上游已修好就恢復並刪除該條。

上游改 `README.md`：整份貼進 `README.en.md`（第一行換回語言切換列），再把產品事實的變動併入繁中 `README.md`。

每週 `upstream-check` workflow 會自動跑第 2 步。
