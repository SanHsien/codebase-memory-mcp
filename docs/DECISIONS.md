# 決策紀錄

- **上游基準**：`DeusData/codebase-memory-mcp` `main`（MIT）。同步規則見 [`UPSTREAM.md`](UPSTREAM.md)。
- **只留 `main` 分支與最新的上游版本 tag／release**（目前 `v0.13.0`）：release 資產鏡像自上游並核對雜湊，tag 指向本 fork 同步到該版本的提交；上游發新版時換掉舊的。上游的其他分支與舊 tag 不留在 fork；名稱與 SHA 存於 [`records/`](records/)，上游 repo 仍保有。
- **不刪非 Windows 的程式碼與文件**：本專案要能索引各平台、各語言的專案，且發佈、測試與 CI 相互引用這些檔案。「Windows 為主」由文件、CI 與 gate 表達。
- **動 C 原始碼的規則**：先寫會失敗的測試、確認失敗再修；本機以 MSYS2 CLANG64 建置與跑相關 suite。
- **README**：上游英文原文移到 `README.en.md`，另寫繁中 `README.md`，避免每次同步整檔衝突。
- **換行**：不加全域 `eol=lf`，上游有依賴 CRLF 的測試語料。
- **不啟用 `scripts/hooks`**：pre-commit 需要 clang／cppcheck／make。
- **commit 加 `-s`**：上游 DCO workflow 要求 `Signed-off-by`。
- **停用上游的排程與發佈 workflow**：`nightly-soak`、`cache-warm`、`scorecard`、`stale`、`pages`、`release`、`issue-labeler`、`label-actions`、`pr-acknowledgement`；可用 `gh workflow enable` 復原。
- **2026-12-26 減少 Actions 用量**：`test-impact-artifact` 拿掉 push 觸發，只留每週與手動。每次約 52 分鐘，產物只供 PR 縮小測試範圍，而近 14 天只有 3 個 PR；找不到產物時 `test-impact-bundle.sh` 回 3，PR 改跑全部測試，不會漏測。`codeql.yml` 的 push 略過只改 Markdown 的提交，每週完整掃描不變。PR 變多時恢復 push 觸發。
- **2026-11-14 `test-impact-artifact` 紅燈的根因是文法產生碼進了 test-impact 的整圖建置，修法是根目錄 `.cbmignore` 排除 `tools/tree-sitter-*/`**：失敗訊息 `reading HEAD sources failed: internal/cbm/ac.c` 只是症狀。沒有前一個 bundle 時（上一次失敗就會造成）發佈步驟從零建 HEAD 的整張圖，`test-impact publish` 的預設期限固定 1800 秒（`src/mcp/test_impact_cli.c` 的 `TIC_DEFAULT_DEADLINE_S`）；圖建完時期限已過，下一步讀第一個 C 檔（`internal/cbm/ac.c`）的 `cbm_pinned_tree_read_prefix` 就因逾時失敗。慢的原因：探索只跳過名為 `vendored`／`vendor` 的目錄，`tools/tree-sitter-*/src/parser.c` 都在建圖範圍內，`tools/` 底下的 C 檔從 11-11 的 26 MB（`278b8eac`，發佈步驟 5.5 分鐘）漲到 109 MB（`tools/tree-sitter-vbnet`、`tools/tree-sitter-sql` 各約 41 MB），上游的整圖發佈同期從 17 分鐘（含 VB.NET）增至 27 分鐘（再加 SQL），本 fork 超過 30 分鐘。上游自己 11-12 的兩次執行也紅在同一步（一次同樣的訊息，一次是整圖逾時），之後靠增量路徑（有前一個 bundle，32 秒）才變綠，上游並未修；整圖路徑隨時會再紅。修法：`.cbmignore` 加 `/tools/tree-sitter-*/`（產品編譯的是 `internal/cbm/vendored/` 底下的副本，`tools/` 底下只是文法來源）；`tools/tests/test_generated_sources_excluded_from_graph.py` 釘住「超過 2 MiB 的 C 系檔案（vendored 目錄外）必須被 `.cbmignore` 排除」，新文法不會再把問題帶回來。本機 MSYS2 CLANG64 量測同一棵樹（`641a0d7a`＋一行註解的探測 commit）的整圖 `test-impact select`：修法前（期限放寬到 3000 秒）跑了 43 分 54 秒，仍以 `the graph of HEAD could not be built: frozen status 11, evidence 25, 191 file error(s)` 逾時失敗（與上游 11-12 整圖那次相同的訊息）；修法後 5 分 39 秒完成。這是 Windows 本機量測，CI 上的 `publish` 步驟是否回到 30 分鐘內，要等 push 後 workflow 實際跑完才知道。未動上游持有檔案，不需登記 DIVERGENCE；不改上游的 1800 秒期限。
- **上游 issue／PR 只在本 repo 分流**，不在上游留言或開 PR：見 [`records/upstream-triage-2026-09-29.md`](records/upstream-triage-2026-09-29.md)（全量）、[`records/upstream-triage-2026-10-07.md`](records/upstream-triage-2026-10-07.md)、[`records/upstream-triage-2026-10-16.md`](records/upstream-triage-2026-10-16.md)、[`records/upstream-triage-2026-10-24.md`](records/upstream-triage-2026-10-24.md)、[`records/upstream-triage-2026-10-25.md`](records/upstream-triage-2026-10-25.md)、[`records/upstream-triage-2026-10-26.md`](records/upstream-triage-2026-10-26.md)、[`records/upstream-triage-2026-10-28.md`](records/upstream-triage-2026-10-28.md)、[`records/upstream-triage-2026-11-02.md`](records/upstream-triage-2026-11-02.md)、[`records/upstream-triage-2026-11-04.md`](records/upstream-triage-2026-11-04.md)、[`records/upstream-triage-2026-11-10.md`](records/upstream-triage-2026-11-10.md)、[`records/upstream-triage-2026-11-13.md`](records/upstream-triage-2026-11-13.md)、[`records/upstream-triage-2026-11-22.md`](records/upstream-triage-2026-11-22.md)（增量）。
- **上游自己修好的問題採用上游版本**：2026-10-07 同步時，兩個 setup 腳本改用上游版本（上游改由 `install.sh`／`install.ps1` 強制驗證雜湊）；2026-10-16 同步時，作用域名稱索引、呼叫歸屬、Cypher 長鏈與 UNION、`/api/index` 跳脫、scoop 版本規則改用上游版本；2026-10-24 同步時，watcher 的 UTF-8 路徑、Rust 泛型 impl 的 self 型別改用上游版本（細節見該次分流紀錄）；2026-10-26 同步時，SvelteKit HANDLES 邊屬性的跳脫改用上游的 `sveltekit_handles_props`；2026-10-28 同步時，Python 遞迴 lambda 的重入保護（PR 2422）與 SQLite 寫入器 64 位元頁面偏移（PR 2622）改用上游版本。2026-11-04 同步時，Windows `cbm_setenv` 改用上游的 `_wputenv_s`，Elixir `when` 守衛拆解改用上游的 `cbm_elixir_def_head_unwrap_guard`。2026-11-10 同步時，`nul` 檔案的控制檔走訪修正（PR 2903）改用上游版本，刪對應分岔列。
- **提交訊息不寫 `#編號`**：fork 沒有開 issue，`#2655` 這類寫法會被 GitHub 連到上游，在上游 issue 留下反向連結；改寫成「上游 issue 2655」。
- **2026-11-04 整批三方合併上游 `83109dd..e0c7a1da`（684 個 commit，243 檔，+41768／−6595）**：11-02 只分流的 507 個 commit 加其後 85 個非 merge commit 一次合併，不單筆挑（commit 互相依賴）；12 檔衝突，本 fork 的修正在上游自己修好處改用上游版本、其餘保留並登記在 `DIVERGENCE.md`；commit／PR／issue 水位推進到 `e0c7a1da`／2909／2908。驗證：MSYS2 CLANG64 建置、完整 C 測試全綠（10236 passed、110 skipped）、`dev_check.ps1` 綠。逐筆結論與驗證細節見分流紀錄。
- **2026-11-11 獨立覆核（fresh-context 覆核者，不是作者）發現 F1–F9，逐項先紅後綠修正**：F1 Windows `search_code` 把 `file_pattern` 與專案根路徑內插進 PowerShell 命令列，U+2018–U+201B 能終止字串（改由暫存檔傳入，並在 Windows 拒絕這些字元）；F2 Rust `src/bin`、`tests`、`examples`、`benches` 的獨立 crate 被併入 `src/` 或 `tests/` 模組樹（上游 `6d34ca15` 仍同；各自視為 crate root）；F3 Rust `use` 樹遞迴無深度上限（上限 256）；F4 Rust 內嵌 `mod` 本體裡的 `use` 全部遺失（測試確認為真，已修）；F5 `search_scratch_t` 註解與實作不符（改註解說明例外與安全理由，未改程式）；F6 `windows_volume_present` 遇 `/c/...` 等非 `X:` 形式回 true（改視為不確定）；F7 目錄項名稱截斷可能切斷 UTF-8（退回字元邊界）。**F8（hook 解除後留空殼）、F9（`ACCESS_DENIED` 重試）只記錄不改**，列在 `ROADMAP.md` 中期表。F2 為 11-10 同步引入，其餘既有。
- **2026-11-12 增量三方合併上游 `edfb824f..f5d57465`（123 個 commit：87 個非 merge、36 個併入的 PR，82 檔）**：`git apply -3 --index` 以 blob 級三方套用（fork 與上游無共同祖先，不能 `git merge`）；2 個衝突：`README.md` 保留繁中入口、`registry.c` 取上游的 `cbm_alloc` 並保留 NULL 檢查。commit／PR／issue 水位推進到 `f5d57465`／2959／2961（2961 在 commit 前才出現，於後續 commit 補分流）。新 PR 與 issue 的逐筆判定見分流紀錄。新增 VB.NET 文法（163 種語言）。
- **2026-11-10 增量三方合併上游 `e0c7a1da..edfb824f`（85 個 commit、15 個併入的 PR，54 檔，+4347／−286）**：commit／PR／issue 水位推進到 `edfb824f`／2943／2941；3 個檔案衝突（`README.md`、`extract_defs.c`、`test_cli.c`）。逐筆結論、先紅後綠輸出與剩餘環境類失敗見分流紀錄。
- **2026-11-13 增量三方合併上游 `f5d57465..a3e9c91a`（25 個 commit，70 檔）**：fork 與上游無共同祖先，依 11-12 的方法：與基準相同的 67 檔直接取上游版本，fork 改過的 3 檔（`README.md` 取繁中版、`src/pipeline/registry.c` 與 `tests/test_pipeline.c` 三方套用乾淨）；`README.en.md` 改為上游全文。併入的 PR 2952、2957、2959、2962、2967、2968 採用（2957 的授權核對通過）；**2959 推翻 11-12 的「不採」**，理由：本 fork 未分岔其檔案，部分採用會留下不一致的 test-impact 腳本與測試，11-12 的觸發條件已成立。未併入的 PR 2965、2966、2969–2972 與 issue 2963、2964 延後，不移植。水位推進到 `a3e9c91a`／2972／2964。逐筆結論與驗證見 [`records/upstream-triage-2026-11-13.md`](records/upstream-triage-2026-11-13.md)。
- **2026-11-16 覆核 F8／F9 裁決**（主人授權小瑪）：F8（解除 hook 後留下空殼）處理，先在本 fork 寫重現測試，重現不了就以無法重現結案。F9（`ACCESS_DENIED` 重試）暫緩，不主動放寬重試判斷；只在實測出現掃描程式鎖檔以外的暫時失敗時再處理，且不得對永久拒絕無限重試。
- **2026-11-22 增量三方合併上游 `a3e9c91a..1111d9a9`（121 個 commit、27 個併入的 PR，186 檔）**：合併前掃描隱藏內容與新網路端點，無命中；與基準相同的 148 檔取上游版本，fork 改過的 37 檔逐檔 `git apply -3`（32 檔乾淨、5 檔衝突），`README.md` 保留繁中版。27 個併入的 PR 全部採用，其中 11-13 延後的 2966、2969、2970、2971、2972 觸發條件已成立；`internal/cbm/extract_usages.c` 衝突：保留 fork 的祖先堆疊版本，把上游 `d5ff4229` 的 climb 記憶移植到游標路徑，祖先堆疊路徑加每層定案旗標；先紅後綠：上游新測試 `complexity_usage_classifiers_on_deep_nesting_are_linear` 在只保留 fork 版本時失敗（比值 3.96：fork 的祖先堆疊每次都從頭爬過未定案的層），修正後比值 2.00 通過（登記於 `DIVERGENCE.md`）。未併入的 31 個 OPEN PR 延後並以 `monitored` 釘住 head；3060 已關閉不採。29 個新 issue：2993、3015 隨 PR 3030、3016 修好，其餘延後（Windows 相關 3020、3043 註明觸發條件）。水位推進到 `1111d9a9`／3072／3074。逐筆結論與驗證見 [`records/upstream-triage-2026-11-22.md`](records/upstream-triage-2026-11-22.md)。

## 2026-12-09：Scorecard「Vulnerabilities」告警 #33（PYSEC-2026-1845）

OSV 指出 `pytest` 在 9.0.3 以前的暫存目錄處理有弱點（CVE-2025-71176）。`requirements-dev.txt` 原寫 `pytest>=9`，下限落在受影響範圍內，掃描器照下限判定。下限改為 `pytest>=9.0.3`（本機實際裝的是 9.2.0，只在開發期跑 `tools/tests`）。驗證：`tools\dev_check.ps1` 通過。Dependabot 告警在這個 repo 已是 0，這條只靠 Scorecard 下次掃描自動關閉。

## 2026-12-15：`main` 上 DCO 紅燈（`b5835d36`）與補救

`scripts/check-dco.sh` 只檢查「這次 push 的新 commit」，要求每個非 merge、非 bot 的 commit 帶與作者 email 相符的 `Signed-off-by`。`main` 上有五個 commit 沒簽：`edc5bd80`、`4b55fde6`、`5bc97902`、`afafd0df`（11-29，紅）、`b5835d36`（12-13，紅）。後兩個是 README 的 Ko-fi／ECPay 徽章，作者名是 `San-Hsien`（另一個提交身分，非 `git commit -s` 流程）。`main` 已推送，不重寫歷史（不 force-push）；腳本與 `CONTRIBUTING.md` 沒有 remediation commit 或豁免清單的機制，唯一出口是：之後每個 commit 都加 `-s`，下一次 push 的範圍只含新 commit，DCO 即回綠。本節所在的 commit 起一律 `-s`；README 徽章這類零碎編輯也要走同一條規則，不要用 `git commit` 無旗標或網頁編輯。

## 2026-12-25：graph-ui 相依告警與記憶體基準

- `graph-ui`：`vite` 6.4.6、`semver` 7.8.6／6.3.2、`jsdom` 31.3.0；`npm audit` 為 0。取代 Dependabot PR 6、7。
- C：本 fork 改過的三個檔案原本用 `malloc`／`free`，改用 `mem_core` 的分類配置函式；`scripts/memory-core-baseline.txt` 依實際值調低。行為不變。
- 驗證：`mem`、`php_lsp`、`extraction`、`pipeline` 四組 C 測試、`lint-format`、`lint-no-suppress`；前端正式建置與 `src/architecture`、`src/browser-ai`、`src/provider`、`tools` 的測試。本機剩 3 項失敗與改動無關：2 項要建立符號連結的權限，1 項的 `bash` 是 WSL。
- 本機跑 C 測試：用 `powershell.exe`（5.1）執行 `scripts/ci/new-protected-temp-root.ps1`，把 `TMP`、`TEMP`、`TMPDIR`、`CBM_CI_TEMP_ROOT` 設成它印出的路徑，再直接跑 `build/c/test-runner <組名>`。不要用 `timeout` 包住：混用兩套 MSYS 會讓測試程式建不出隔離環境。

## 2026-12-25：重新停用上游 workflow；同步 v0.13.0 的評估

- 2026 年秋天決定停用的上游 workflow 又全部變成啟用。已重新停用 `nightly-soak`、`stale`、`pages`、`release`、`issue-labeler`、`label-actions`、`pr-acknowledgement`。`scorecard` 與每週一次的 `cache-warm` 保留啟用。
- Scorecard 的 SASTID 提示（#34）以「不修正」結案：它計算 PR 上的 SAST 次數，本 fork 直接推 `main`，而 `CodeQL SAST` 每次推送都會跑。
- 上游 v0.13.0（自 `1111d9a` 起 494 筆提交）三方合併後有 11 個檔案衝突，主要在 `extract_defs.c`、`extract_usages.c`、`extract_calls.c`、`java_lsp.c`、`php_lsp.c`、`store.c` 的本 fork 效能修正。還沒同步；要逐段合併並重跑完整 C 測試。重現衝突清單：`git merge-tree --write-tree --merge-base=1111d9a9e --name-only origin/main v0.13.0`。

## 2026-12-25：`cache-warm` 不再預熱 macOS

本 fork 只維護 Windows，沒有自動執行的 macOS 工作會用到這些快取，而 macOS 執行器常常排不到，讓排程變紅。只移除兩列 macOS；Windows 與 Ubuntu 保留。

## 2026-12-26：停用 `pr.yml`、`smoke.yml`、`cache-warm`、`test-impact-artifact`

維護者只用 Windows，本 fork 直接推 `main`，PR 只有 Dependabot 開的。`pr.yml` 大多在 macOS 與 Linux 上跑，對這種 PR 沒有幫助；`smoke.yml` 只在上游的 `qa/smoke-**` 分支觸發；另外兩個只替 `pr.yml` 準備快取與測試清單。檔案都保留，減少同步衝突，可用 `gh workflow enable` 復原。

`main` 與 PR 仍由 `gate (windows / py3.14)` 把關。C 程式碼改動用 `docs/DEVELOPMENT.md` 的 MSYS2 步驟在本機驗證，或手動啟動 `c-tests-windows.yml`（只跑 Windows；2026-12-27 新增）。

## 2026-12-27：F8（移除 hook 後留下空的 `hooks`）結案，不修

讀 `src/cli/cli.c` 確認：移除最後一個 hook 時，`write_hook_event_array` 會刪掉整個事件，只留下 `"hooks": {}`。這個空物件不影響任何 agent，重新安裝也會照常寫入（`cli_hermes_hook_reinstalls_after_uninstall_empties_hooks` 已涵蓋空容器）。程式無法分辨空的 `hooks` 是本工具建立的，還是使用者原本就有，刪掉反而會動到不屬於自己的設定。取代 2026-11-16「先寫重現測試」的裁決。這次只讀程式，沒有另寫測試。

## 2026-12-27：同步 v0.13.0；上游改追發行版

- 內容與逐段衝突處理見 [`records/upstream-triage-2026-12-27.md`](records/upstream-triage-2026-12-27.md)。
- `tools/upstream_baseline.json` 改為 `track: release`：上游 `main` 一天約 60 個 commit，追不完也不需要；本 fork 鏡像的就是發行版。發行版之後才開的 PR／issue 留到下一版再分流。
- 新增 fork 自有的 `c-tests-windows.yml`：上游的 `dry-run.yml` 會跑 macOS、Linux 與 ARM，維護者用不到。推到 `ci/**` 分支會自動跑。
- 帶入上游 `941563d0c`：發行後才把各套件檔的版本與雜湊改成 v0.13.0。少了它，`test_version_metadata_contract.sh` 會失敗。

## 2026-12-28：OpenSSF Scorecard 只留每週一次

GitHub 會因 Actions 用量停用整個 fork（近期已有數個 fork 遇到），所以先關掉沒有作用的觸發。改檔而不是用 `gh workflow disable`：按網頁的 Enable 會把停用的 workflow 一起重新打開。

這個評分看的是 repo 設定，不隨每次推送改變；兩週內被推送觸發 11 次。每週排程保留，另可手動執行。

**還原**：把該檔的 `on:` 改回上游版本。
