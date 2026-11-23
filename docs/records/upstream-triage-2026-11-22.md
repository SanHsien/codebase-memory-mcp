# 上游同步（2026-11-22）

範圍：上游 `main` 由 `a3e9c91a` 前進到 `1111d9a9`（121 個 commit，27 個併入的 PR；186 檔，+2996061／−2956，其中約 292 萬行是 VBA 與 Haskell 文法的 `parser.c`、`grammar.json` 等產生碼）。`check_upstream_updates.py` 的 PR 水位推進到 3072，issue 水位推進到 3074（3073、3074 於驗證完成後的最後一次 `--strict` 才出現，一併分流）；未併入的 PR 以 `monitored` 釘住當下的 head 與狀態。

## 做法

fork 與上游沒有共同祖先，依 11-12／11-13 的方法分檔處理：

1. 合併前掃描整段 diff 的新增行：零寬／雙向字元、120 個以上連續空白、400 字元以上的超長行（產生碼除外）、200 字元以上的 base64 樣式字串、`eval(`、`curl|sh`、`iwr|iex`、`Invoke-Expression`、破沙盒旗標、提示詞注入樣式字句、新增 URL，以及 C／腳本中新增的 `socket`／`connect`／`getaddrinfo`／`WinHttp`／`system(`／`popen(`／`CreateProcess`。結果：無命中；超長行只有 `Makefile.cbm` 的測試來源清單與 `MANIFEST.md` 的說明段；新增 URL 只有 `harumiWeb/tree-sitter-vba`、`sourcegraph/tree-sitter-jsonnet`、`tree-sitter/tree-sitter-haskell`（`THIRD_PARTY.md` 的授權來源）與 README 徽章。沒有新增網路端點、遙測或執行外部命令的程式。
2. 本 fork 與基準 `a3e9c91a` 內容相同的 148 檔：直接取上游版本（`git checkout 1111d9a9 -- <檔案>`）。
3. 本 fork 改過、上游也改過的 37 檔（不含 `README.md`）：逐檔 `git apply -3 --index`。32 檔乾淨套用，5 檔衝突，處理見下表。
4. `README.md` 取 fork 的繁中版，只把語言數改為 164；`README.en.md` 改為上游新版全文，前面加語言切換列。
5. `scripts/audit-license-provenance.py`：`PROVENANCE AUDIT PASSED`（新增的 VBA 文法與重新產生的 Haskell 文法授權都有登記）。

## 衝突處理

| 檔案 | 處理 |
|---|---|
| `internal/cbm/extract_usages.c` | 保留 fork 的祖先堆疊版本（`CBMUsageAncestors`，`DIVERGENCE.md` 該列），把上游 `d5ff4229` 的「climb 記住已走過路徑」移植過來。第一輪只保留 fork 版本整檔，上游新測試 `complexity_usage_classifiers_on_deep_nesting_are_linear` 失敗（`nest.kt usage climb 81799 -> 323599 (ratio 3.96)`，上限 2.75）。只移植到游標路徑仍失敗（3.97）；加計數器量測後確認工作全在祖先堆疊路徑的 binding climb：每個識別字的 climb 停在已定案的層時沒有把沿途各層標為已定案，所以下一個識別字又從頭爬（402 次走到根、398 次中途停，合計 79802 步）。修正：每層加 `bind_settled`／`write_settled`，climb 走到根未定案或撞到已定案的層時，把沿途各層標為已定案（層被取代時旗標重設）。修正後 `nest.kt usage climb 2398 -> 4798 (ratio 2.00)`，`complexity` 41 passed。量測用的計數器已移除。 |
| `internal/cbm/extract_unified.h` | 兩邊都留：fork 的 `struct CBMUsageAncestors` 前置宣告，加上上游的 `CBMOccurrenceClimb` 與 `WalkState` 欄位（`walk_depth` 由 `extract_unified.c` 的上游程式維護，climb 欄位由上一列的游標路徑使用）。 |
| `internal/cbm/extract_defs.c`（3 處） | 裝飾器兩處：保留 fork 吃 `CBMExtractCtx` 的 `extract_decorators`／`extract_route_from_decorators` 呼叫，加上上游新增的 Python／Go `def_set_type_params`／`def_set_global_names`。Go `var_spec`／`const_spec`：保留 fork 的「一行多名稱各自輸出」（`for_each_field_child`），把上游新增的值型別（`go_value_type_text`、const 區塊重複上一個 spec 的型別）透過 `push_go_spec_var` 的 `user` 參數寫入每個名稱的 `CBMDefTypeFacts.value_type`。上游版本只給第一個名稱。 |
| `internal/cbm/lsp/go_lsp.c`（2 處） | 兩邊都留：上游新增的函式（`go_walk_func_literal`、`go_symbol_type`、`go_lookup_callable` 等，以及函式自行宣告的型別名稱）放前面，fork 的深度保護入口宣告（`go_parse_type_node_inner`、`go_eval_expr_type_inner`）緊接在各自的入口之前。 |
| `internal/cbm/lsp/py_lsp.c` | 兩邊都留：fork 的 `PY_TYPE_TEXT_MAX_DEPTH` 與 `py_parse_type_text_depth` 前置宣告，加上上游的 `g_py_type_scope`。上游在型別文字解析中插入的作用域查詢已乾淨套用到 fork 的深度版本函式內。 |

## 併入的 PR（已在 main，全部採用）

| PR | 內容 | 決定 |
|---:|---|---|
| 2360 | Scala：解析 import selector，依套件解析 import（含 index 格式升版） | 採用 |
| 2547 | Haskell 文法：跳脫字元常值不再吞掉下一個定義（上游 issue 2439；vendored 文法改為上游自行維護的 fork） | 採用；授權核對通過 |
| 2966 | 貢獻指南：更新過時的測試檔參照 | 採用（11-13 延後，觸發條件「上游併入」已成立） |
| 2969 | 新增 VB6／VBA 文法（164 種語言） | 採用（11-13 延後，觸發條件已成立）；`audit-license-provenance.py` 通過 |
| 2970 | 測試影響：解析缺口只點名到達的函式、變數、巨集 | 採用（11-13 延後，觸發條件已成立） |
| 2971 | MCP：請求取消時停止快取掃描與找不到專案時的列表 | 採用（11-13 延後，觸發條件已成立） |
| 2972 | C#：本地函式內的呼叫歸屬到外層方法（修上游 issue 2964） | 採用（11-13 延後，觸發條件已成立）；本 fork 的 C# 回歸測試見驗證段 |
| 2974 | 圖內容在不同次執行間不一致的兩個原因與三種靜默遺失（含 pkgmap、jsonnet scanner 每個 parser 獨立狀態、graph buffer 擴充失敗、非 UTF-8 原始碼、C# using 超過 256 項） | 採用 |
| 2975 | 上游 issue 514：帶點的別名 import 與非 JS 別名 import 留在其模組 | 採用 |
| 2977 | 登錄表：名稱相符但沒有東西連到接收者的成員呼叫不綁定 | 採用 |
| 2978 | `trace_path` 可選列出可能的覆寫目標 | 採用（預設關閉） |
| 2981 | C# 運算子節點、C 遞增記為寫入、八個語言 pass 的線性化 | 採用；`extract_usages.c` 的部分移植到 fork 版本（見上表） |
| 2983 | C 系字串中 CRLF 的行接續與 LF 同樣處理（上游 issue 1546，含 C/C++ 跨檔 pass） | 採用；Windows 相關，先紅後綠見驗證段 |
| 2984 | `softprops/action-gh-release` 3.0.3 → 3.0.4 | 採用（本 fork 停用 `release` workflow，只同步檔案） |
| 2985 | `vmactions/freebsd-vm` 1.5.9 → 1.6.0 | 採用 |
| 2988 | CI：最慢 suite 表在 uutils sort 下的修正，印出 CPU 與 SHA 支援 | 採用 |
| 2989 | pkgmap：同一份 manifest 的候選依 parser 順序（修 2974 的回歸） | 採用 |
| 2992 | 測試：subprocess 只量一棵行程樹的閒置與負載記憶體 | 採用（11-12／11-13 的 `subprocess` 負載門檻失敗即此測試） |
| 3016 | `search_graph`：空的 `semantic_query` 陣列不再擋住 BM25 查詢（修上游 issue 3015） | 採用 |
| 3030 | C/C++：`#include` 依索引的 repo 根解析，標頭變動時增量重抽 includer（修上游 issue 2993） | 採用 |
| 3031 | 測試：更新測試的解壓上限依 fixture 大小 | 採用 |
| 3032 | semantic pass：慢路徑 import map 的鍵改經記憶體核心配置 | 採用 |
| 3034 | LSP：Go、Python 的宣告型別在寫下它的作用域解析一次 | 採用 |
| 3035 | 測試：複製映像與安裝測試不再對 test runner 計算雜湊（改用 image probe；Windows 連結 TRE） | 採用 |
| 3037 | discover：索引 `deploy/` 設定檔，`env` 只在是 virtualenv 時跳過 | 採用 |
| 3040 | LSP 跨檔 pass 改成一張引擎表；更多語言的宣告型別列 | 採用 |
| 3041 | 共用跨檔層的 site hook 與 Protobuf 的每檔作用域事實 | 採用 |

## 未併入的 PR（延後，`monitored` 釘住 head）

新 PR 全部延後到上游併入再評估，不移植。觸發條件都是「上游併入（或 head 變動時重讀）」，`monitored` 會在 head 或狀態變動時讓 `--strict` 轉紅。

| # | 標題（縮） | 備註 |
|---:|---|---|
| 2976 | Python：函式內 import 綁在其 def 的作用域 | |
| 2979 | ObjectScript 文法更新到 v1.11.0（+222 萬行） | 併入後以 `audit-license-provenance.py` 與 `vendored-checksums` 核對 |
| 2987 | 測試：複製映像的 daemon 測試在 sanitizer 下不依賴 CPU | |
| 2990、2994 | CLI：`install --skip-binary` 保留既有執行檔（兩個做法） | |
| 2991 | daemon：對端映像摘要不同一律判為不符 | |
| 2996 | pipeline：帶 BOM 的 `requirements.txt` 依 pip 方式讀取（修上游 issue 2941） | Windows 編輯器常帶 BOM，併入後優先採用 |
| 3000 | COBOL：`LINE_PREFIX_COMMENT` 掃描在 EOF 終止（修上游 issue 2998 worker livelock） | |
| 3012 | TS：本地綁定的被呼叫者不再猜同名函式 | |
| 3019 | CLI：解除安裝檢查代理項目所有權時尊重 `--dir`（相關上游 issue 3020，Windows） | Windows 相關，併入後優先採用 |
| 3023 | daemon：以 O_PATH 驗證私有目錄祖先（Linux） | |
| 3028、3069 | Cypher：`WITH COUNT` 忽略未綁定值；`=~` 無法編譯時回報錯誤（修上游 issue 3022） | |
| 3029 | CLI：已安裝的圖查詢指引更正 | |
| 3038 | import：ES import 指向不存在的檔案或外部套件時不綁定 | |
| 3039 | 登錄表：Scala 呼叫的同檔候選排第一 | |
| 3045 | daemon：連結後把建置指紋寫入 ELF（Linux） | |
| 3048 | C++：GoogleTest 本體內呼叫的呼叫者命名 | |
| 3049、3054 | 呼叫解析：每檔一個引擎答案索引 | |
| 3052 | Protobuf 與 Make 的 import 指向路徑所指的檔案 | |
| 3053 | LSP：沿型別祖先鏈的成員查找，PHP 改用它 | |
| 3056 | Terraform：Terragrunt stack 來源與 stack locals（修上游 issue 3013） | |
| 3064 | store：非 UTF-8 路徑保留架構投影 | |
| 3066 | 區分未使用的符號與未解析的呼叫者（外部貢獻，21 檔） | |
| 3067 | 原始碼片段包含 Markdown 段落本體 | |
| 3071 | `actions/setup-go` 7.0.0 → 7.1.0 | |
| 3072 | FastAPI `Depends()` pass 在平行 pipeline 上執行 | |

舊的延後項也一併釘住：2809、2909、2914、2915（ROADMAP 既有觸發條件「上游併入」）、2965（11-13 延後）。釘住的是 2026-11-22 查到的 head；本輪沒有重讀這些 PR 的 diff，只確認仍為 OPEN。

**3060（Revert/neo4j coexistence，148 檔 +29410）**：上游未併入即關閉。不採用，無後續動作；`monitored` 不釘。

## 未併入的 issue

| # | 標題（縮） | 決定 |
|---:|---|---|
| 2993 | C/C++ 的圖依啟動目錄而不同 | 已由 PR 3030 修好並關閉，隨本次同步採用 |
| 3015 | `search_graph` 空 `semantic_query` 卡住 Claude Code | 已由 PR 3016 修好並關閉，隨本次同步採用 |
| 2998 | COBOL 小檔讓 worker livelock | 延後；修正在 PR 3000（未併入） |
| 3013 | Terragrunt stack 連結 | 延後；修正在 PR 3056（未併入） |
| 3014 | 啟動時可略過祖先目錄檢查（Landlock） | 延後；Linux 沙箱，相關 PR 3023 未併入 |
| 3020 | **Windows**：解除安裝找不到 `install.ps1` 的預設位置、`uninstall --dir` exit 1 | 延後；相關 PR 3019 未併入。觸發：3019 併入，或本機解除安裝時重現 |
| 3022 | `=~` 不支援的樣式靜默回 0 列 | 延後；修正在 PR 3069（未併入） |
| 3043 | **Windows**：專案根路徑含非 ASCII 字元時 watcher 永不輪詢（errno=42） | 延後；尚無上游 PR。本機 repo 在 `C:\GitHub` 下（純 ASCII），不受影響。觸發：上游 PR，或本機索引非 ASCII 路徑的專案 |
| 2997、3006、3007、3008、3009、3010、3011、3044、3055、3073、3074 | 各語言抽取缺陷（JS 物件屬性函式、Rust 接收者型別、T-SQL、TS getter 鏈、Dart 兩項、Java 同名多載、Blazor、WordPress 內嵌 HTML 的 PHP 範本整檔 `parse_unusable`、Dart 欄位存取被綁到無關類別的同名方法） | 延後；尚無上游修正，本 fork 無對應分岔。觸發：上游 PR |
| 3004 | 提交了符號連結的 repo 被 auto_index 跳過 | 延後；尚無上游修正。觸發：上游 PR，或本機遇到 |
| 3005、3062 | hook-augment：空索引時仍每次啟動；五列上限擠掉函式定義 | 延後；尚無上游修正。觸發：上游 PR |
| 3017 | macOS：`/tmp` 鎖檔被刪除重建後 daemon 無法連線 | 延後；macOS 專屬 |
| 3018 | watcher 觸發的重新索引刪掉跨 repo 連結 | 延後；尚無上游修正。觸發：上游 PR，或本機使用跨 repo 連結時遇到 |
| 3021、3057 | 功能請求：命名 session 的專案；CLI 模式公開工具輸入 schema | 延後；功能請求 |
| 3025 | 上游 security advisory 補上回報者並發布 CVE | 不適用；上游的 advisory 管理，與 fork 程式碼無關 |
| 3050、3058 | 產生的用戶端檔案教了無法執行的呼叫語法；OpenCode 使用回報 | 延後；尚無上游修正。觸發：上游 PR |

## 驗證

Windows 11、MSYS2 CLANG64，ASan＋UBSan test-runner（`TEST_SEAMS=1`）。依 11-12 的配方：受保護暫存根放在使用者家目錄下（`new-protected-temp-root.ps1`，Windows PowerShell 執行），`HOME`、`USERPROFILE`、`TEMP`、`TMP`、`TMPDIR`、`CBM_CI_TEMP_ROOT`、`LOCALAPPDATA`、`APPDATA` 指向該根，test-runner 與 image probe 的副本放在根下 `bin/`；197 個 suite 各自獨立執行，4 路並行，`timeout 1800`。同步前的基準沿用 11-13 同步後的結果（192/194，非零的 `extraction`、`stack_overflow_c` 為計時門檻）：之後 C 程式沒有改動。

| 回合 | 程式 | 結果 |
|---|---|---|
| 1 | 同步後，`extract_usages.c` 只保留 fork 版本 | 195/197 rc=0；非零：`complexity`（`complexity_usage_classifiers_on_deep_nesting_are_linear`，比值 3.96）、`extraction`（`extract_wide_flat_file_is_linear` 與 `extract_ts_many_decorated_methods_is_linear` 兩個計時門檻） |
| 2 | 加上 climb 記憶修正（最終版本） | 195/197 rc=0；非零：`test_impact_inventory`（`native_inventory_merge_base_rejected_even_when_equal`）、`stack_overflow_c`（`python_many_unique_names_one_scope_linear` 21.5 秒，上限 20 秒）。兩個 suite 單獨重跑都通過（7 passed、25 passed），第 1 回合兩者也通過，判定為並行負載下的不穩定，不是同步造成的回歸。`complexity`、`extraction` 通過 |

### 先紅後綠

- **fork 的修正**：`complexity_usage_classifiers_on_deep_nesting_are_linear`（上游新測試）：fork 版本 `81799 -> 323599 (ratio 3.96)` 失敗 → 修正後 `2398 -> 4798 (ratio 2.00)` 通過。
- **Windows 相關的上游修正（PR 2983，上游 issue 1546，CRLF 檔案中 C 系字串的行接續）**：暫時讓 `cbm_c_mask_crlf_splices` 直接回傳原文再建置，5 個測試失敗：`extract_cpp_crlf_string_splice_keeps_later_functions_issue1546`、`extract_c_family_crlf_string_splice_parses_clean_issue1546`、`extract_c_crlf_splices_in_macro_comment_and_string_issue1546`（`extraction` 559 passed、3 failed）、`clsp_issue1546_cross_entry_points_read_crlf_string_splice`（`c_lsp` 782 passed、1 failed）、`cross_file_cpp_lsp_after_crlf_string_splice_issue1546`（`parallel` 91 passed、1 failed）。還原後（第 2 回合）三個 suite 全部通過。

### 維護 gate

- `make -f Makefile.cbm lint-format lint-no-suppress`：exit 0（`extract_usages.c` 一行依 clang-format 斷行，在測試之後，只改空白）。
- `scripts/audit-license-provenance.py`：`PROVENANCE AUDIT PASSED`。
- `tools/dev_check.ps1`：rebase 到 origin 45e1c697（graph-ui proxy 修正）後，第一次跑 `check_divergence` 失敗（93 個分岔檔、登記 92，缺 `graph-ui/tools/lib/static-proxy.mjs`）；補登記後重跑 exit 0、WINDOWS DEV CHECK GREEN，`tools/check_divergence.py`：93 對 93。（rebase 之前的 92 對 92 已不是現況。）
- `tools/check_upstream_updates.py --strict`：exit 0（`monitored` 33 筆無漂移）。

## 未涵蓋範圍

- 沒有跑 CI 完整預設流程：clean sanitizer build、`scripts/test.sh` 契約步驟、prod-binary guard。
- 沒有建置產品二進位做端到端索引。
