# 上游同步（2026-12-27）

範圍：上游由 `1111d9a9` 前進到 `v0.13.0`（`297cc707`，494 個 commit，259 檔；產生的 `parser.c` 佔絕大多數）。PR 與 issue 分流到 v0.13.0 發布時為止：PR 3293、issue 3297。

從這次起**只跟上游的發行版**（`tools/upstream_baseline.json` 的 `track: release`、`ticket_cutoff: release`）。上游 `main` 在 v0.13.0 之後 18 天又多了 1,162 個 commit，逐一追會讓每週檢查永遠是紅的；發行版經過上游完整的測試矩陣，也正好對應本 fork 鏡像的 release。

## 做法

1. 合併前掃描 diff 的新增行（vendored 文法除外）：零寬／雙向字元 0、`curl|sh`／`iwr|iex`／`Invoke-Expression`／`base64 -d`／提示注入字樣 0；新出現的網域只有測試用的保留網域、GitHub、npm、PyPI、MSYS2 與 VirusTotal。
2. `git merge-tree --write-tree --merge-base=1111d9a9 origin/main v0.13.0` 三方合併，13 檔衝突，逐段處理如下。
3. `README.en.md` 換成上游新版全文；`README.md` 只把語言數改為 165。

## 衝突處理

| 檔案 | 處理 |
|---|---|
| `internal/cbm/extract_usages.c` | 保留 fork 的祖先堆疊。上游新增的 ST 規則（`initial_value` 是讀取，不是宣告的名稱）移植到 fork 的 `binding_climb_step` 與 `binding_climb_edge_event`，兩處共用上游的 `is_non_binding_decl_field`。綁定查找保留 fork 的提前結束，再接上游的成員／讀取過濾 |
| `internal/cbm/extract_defs.c` | 兩邊都留：fork 的一個宣告多個欄位（`emit_class_field`），加上上游的 VB.NET 欄位與 `google.api.http` 路由。欄位的 `is_exported` 改用上游依存取關鍵字判斷的 `def_is_exported` |
| `internal/cbm/extract_calls.c` | 保留 fork 的長鏈文字上限，函式簽名改用上游多帶語言的版本 |
| `internal/cbm/lsp/java_lsp.c` | 採用上游新的宣告型別解析。它的泛型遞迴沒有深度上限，所以把 fork 的 `JAVA_LSP_MAX_TYPE_DEPTH` 加到 `java_decl_type`；刪掉沒人用的 `parse_param_text` 包裝 |
| `internal/cbm/lsp/php_lsp.c` | 上游已不在這裡複製 trait 方法，fork 的 trait 索引隨之移除；保留可成長的堆疊（上游仍是固定 256 格，寬檔案會漏類別） |
| `internal/cbm/helpers.h`、`tests/test_java_lsp.c`、`tests/test_mcp.c` | 兩邊都留 |
| `src/store/store.c` | 空 ADR 區段後面補換行：上游已修，採用上游做法；fork 只留標題在檔尾、後面沒有換行的情況 |
| `codeql.yml`、`scorecard.yml` | 保留 fork 釘的 `codeql-action` v4.39.7 |
| `pkg/pypi/requirements-publish.txt` | 保留 `docutils` 0.23.1，加入上游新增的 `hatchling` |

`internal/cbm/lsp/type_registry.c` 的修正上游已有相同內容，刪掉該列分岔登記。

## PR 分流

| 結果 | PR |
|---|---|
| 已在 v0.13.0，隨同步採用 | 3078–3081、3091–3099、3101–3103、3105、3107、3110、3111、3113、3116、3121、3122、3126、3142、3143、3146、3148、3150、3156、3159、3161–3164、3172、3174–3178、3183–3185、3187、3190、3193、3194、3198–3200、3202、3206–3212、3214–3219、3222–3226、3228、3252、3270–3273、3275、3276、3279、3284、3289、3290、3293；先前監看的 2809、2979、2994、2996、3000、3019、3023、3028、3029、3038、3039、3048、3049、3052–3054、3056、3064、3067、3069、3071、3072 |
| 上游已併入 `main`，但在 v0.13.0 之後：等下一個發行版 | 3085、3135、3137、3160、3189、3192、3195–3197、3220、3221、3251、3253–3257、3265、3268、3269、3274、3278、3282、3286、3287、3291、3292；先前監看的 2909、2965、2976、2991、3012 |
| 上游未採用就關閉：不採用 | 3112、3250、3258–3264、3267；先前監看的 2987、2990、3045、3066 |
| 還開著：等上游決定，釘在 `monitored` | 2914、2915、3138、3157、3158、3283 |

## Issue 分流

- 上游已結案 43 件：修正隨所屬 PR 進來，或等下一個發行版。
- 還開著 18 件：3075、3077、3089、3090、3106、3128、3141、3144、3153–3155、3171、3181、3182、3186、3205、3242、3288。沒有一件是本 fork 造成的；都等上游處理。
- 和 Windows 有關的是 3106：加入網域的 Windows 11 電腦上，0.11 之後的版本啟動前就結束。本 fork 沒有這種環境可以重現，不自行修改權限檢查。
