# 路線圖

> 本 repo 後續工作的單一真相源。做完一項，就在同一個 commit 刪掉那一列；新工作只加在這裡。
> 現況段的數字是 2026-12-27 依 `main` `c2df69fa8` 查的快照，開工前先重查 GitHub。

## 現況

`codebase-memory-mcp` 是 `DeusData/codebase-memory-mcp` 的維護 fork：本機程式碼知識圖譜 MCP 伺服器，產品本體以上游為準，本 fork 只加維護層（Windows 維護 gate、上游追蹤與分岔登記、繁中 README；`FORK.md:1-8`）。最近 release 是 v0.12.1（2026-10-23，鏡像自上游 v0.12.1）。
健康：open PR 0、Dependabot 與 code scanning 告警 0，`main` 上 CodeQL SAST、DCO、Fork CI、Scorecard 最近一次皆 success；`Upstream check` 是紅的，代表上游有未審的新項目（見近期表）。CI 只在 Windows 跑測試（2026-12-26 起）。issues 在 GitHub 上已停用。
上游審查水位在 commit `1111d9a9`、PR 3072、issue 3074（2026-11-22 增量三方合併，見 `docs/records/upstream-triage-2026-11-22.md`）（`tools/upstream_baseline.json`）；未併入的上游 PR 以 `monitored` 釘住 head。與上游「No common ancestor」是已知事實，同步用三方合併而非 `git merge` 上游歷史。之後是否出現未審項目，以 `python tools/check_upstream_updates.py --strict` 為準。

## 近期：可以直接動手

| 項目 | 為什麼 | 驗收方式 | 建議執行者 | 證據 |
| --- | --- | --- | --- | --- |
| 同步上游 v0.13.0，並分流水位之後的 PR／issue | 上游自 `1111d9a` 起有 494 筆提交，2026-12-09 發了 v0.13.0；`Upstream check` 已轉紅 | 11 個衝突檔逐段合併，保留本 fork 的效能修正；合併前掃描隱藏內容；在 MSYS2 CLANG64 重跑完整 C 測試；`dev_check.ps1` 綠、`check_upstream_updates.py --strict` exit 0；分流寫進新的 `docs/records/upstream-triage-<日期>.md`；提交要 DCO 簽署，訊息不寫 `#編號` | Claude Opus | `docs/DECISIONS.md` 2026-12-25「同步 v0.13.0 的評估」；`docs/UPSTREAM.md` |
| 鏡像 v0.13.0 release 並換掉 v0.12.1 | 上一列完成後才做 | 資產鏡像自上游且雜湊相符；tag 指向本 fork 同步到該版本的提交；只留最新一個 tag 與 release | Claude Sonnet | `docs/DECISIONS.md:4` |

## 中期：等條件成立再做

| 項目 | 觸發條件 | 驗收方式 | 建議執行者 | 證據 |
| --- | --- | --- | --- | --- |
| 決定是否讓 test impact 支援 MSYS mount 路徑 | 維護者決定處理，或上游改動 `gf_native_metadata_path` | 先有 `/home` 類路徑的重現測試再修；登記分岔；無映射時仍 fail-closed | Claude Opus | `REVIEW.md`「未結」；`src/mcp/test_impact_git.c:718-746` |
| 獨立覆核 F9：`ACCESS_DENIED` 重試 | 已裁決暫緩（2026-11-16，主人授權小瑪裁決）：只在實測出現掃描程式鎖檔以外的 `ACCESS_DENIED` 暫時失敗時處理 | 先有重現測試再改重試判斷；不得放寬為對永久拒絕無限重試 | Claude Sonnet | `docs/DECISIONS.md` 2026-11-11 條；覆核報告原文，尚未在本 fork 重現 |
| ruff 延後紀錄重新評估 | PyPI 出現比 0.17.8 更新的 ruff（2026-12-26 已以 0.17.8 重審），`Dependency freshness` 轉紅 | 用新版跑 gate 規則（`--select E9,F`）通過後更新 `.github/dependency-deferrals.json` 的 `deferredLatest` 與理由，下限不變；`Dependency freshness` success | Claude Haiku | `eecfd5d11`；`REVIEW.md:135-` 2026-10-28 段 |
| 在本機驗證 graph-ui 的測試 | 需要在本機改動並驗證 `graph-ui/` | 改用 CI 使用的 Node 版本跑 vitest，結果與 CI 一致；本機 Node 26 目前 22 個檔失敗，修改前基準同樣失敗，與 dompurify 無關 | Claude Sonnet | 接續開發報告（2026-10-2x）「刻意不做／延後」第三條 |

## 刻意不做

| 不做什麼 | 理由 | 什麼情況下重新考慮 |
| --- | --- | --- |
| 刪除非 Windows 的程式碼與文件 | 本專案要能索引各平台、各語言的專案，發佈、測試與 CI 相互引用這些檔案；「Windows 為主」由文件、CI 與 gate 表達（`docs/DECISIONS.md:5`） | 維護者決定縮小產品支援範圍 |
| 重新啟用上游的排程與發佈 workflow（`nightly-soak`、`cache-warm`、`scorecard`、`stale`、`pages`、`release` 等） | 刻意停用，可用 `gh workflow enable` 復原（`docs/DECISIONS.md:11`） | 本 fork 需要自己的夜間 soak 或發佈流程；`docs/UPSTREAM.md` 第 6 步檢查「暫停」的 workflow 上游是否已修好 |
| 在上游 issue 或 PR 留言、開 PR，或在提交訊息寫 `#編號` | 上游 issue／PR 只在本 repo 分流；`#編號` 會連到上游並留下反向連結（`docs/DECISIONS.md:12,14`）；回貢需維護者當次明確同意（`FORK.md:18`） | 維護者在當次對話明確同意回貢某個修正 |
| 修 YAML 過期鎖回收的競態；修 vendored tree-sitter C++ 解析器處理 8000 層 `std::vector<` 的 46 秒 | 前者需崩潰殘留的鎖加兩個微秒內並行的安裝程式，無法重現；後者在 vendored 程式碼內，不在本 fork 修改範圍（`REVIEW.md:148,153`） | 前者出現可重現的案例；後者上游更新 vendored 解析器 |

## 維護方式

fork：只有 `main` 一條分支，直接推送（`FORK.md:14`）。上游每週一由 `Upstream check` 檢查，紅燈走上面的同步列；依賴新鮮度每月 1 日檢查；動 C 原始碼一律先寫會失敗的測試再修（`docs/DECISIONS.md:6`）。
