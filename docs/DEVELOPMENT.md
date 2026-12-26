# 開發指南

產品架構與功能見上游文件：[`README.en.md`](../README.en.md)、[`CONTRIBUTING.md`](../CONTRIBUTING.md)。本文只寫本 fork 的維護環境。

## 環境

Windows 11、PowerShell 7、Python 3.12+、Git、GitHub CLI。

## 驗證

```powershell
pwsh -NoProfile -File tools\bootstrap_dev.ps1   # 首次：建 .venv、裝依賴、跑 gate
pwsh -NoProfile -File tools\dev_check.ps1       # 之後
```

gate 依序執行：compileall → ruff → pytest（`tools/tests`）→ 文件連結檢查 → 分岔登記檢查，最後印 `WINDOWS DEV CHECK GREEN`。

gate 只驗維護層。C 程式碼用下方的 MSYS2 步驟本機驗證；需要 CI 時手動啟動 `c-tests-windows.yml`，或推到 `ci/**` 試跑分支。上游的 `pr.yml` 自 2026-12-26 在本 fork 停用。

## 維護工具

| 工具 | 用途 |
|---|---|
| `tools/check_links.py` | 維護文件相對連結 |
| `tools/check_upstream_updates.py` | 上游未審查的 commit／PR／issue |
| `tools/check_divergence.py` | 上游檔案改動與 [`DIVERGENCE.md`](DIVERGENCE.md) 是否一致 |
| `tools/check_dependency_freshness.py` | `requirements-dev.txt` 對 PyPI |

## 本機建置與測試 C（Windows）

需要 MSYS2 CLANG64（`pacman -S --needed mingw-w64-clang-x86_64-{clang,clang-tools-extra,zlib,cppcheck,python} make unzip zip`）。
從 MSYS2 CLANG64 的開始功能表捷徑開啟 shell。從別的 shell 直接叫 `bash.exe -l` 會丟失 `USERPROFILE`、`LOCALAPPDATA`、`APPDATA`、`ProgramData`、`PATHEXT`、`ComSpec` 等變數：daemon 測試會失敗，`test.sh` 裡啟動子 PowerShell 的契約（如 Windows 預檢）也會失敗。

```bash
scripts/build.sh CC=clang CXX=clang++          # 產品二進位
scripts/test.sh --suites cypher CC=clang CXX=clang++   # 單一 suite（增量）
make -f Makefile.cbm lint-format lint-no-suppress      # 格式與 NOLINT 檢查
```

- daemon／IPC 類測試需要只有目前使用者可存取的暫存根：先執行 `scripts/ci/new-protected-temp-root.ps1 -Prefix cbm-ci-tmp- -ProtectDir <repo>\build\c`，再把輸出的路徑設為 `CBM_CI_TEMP_ROOT`、`TMP`、`TEMP`、`TMPDIR`。這支腳本要用 Windows PowerShell（`powershell.exe`）執行，PowerShell 7 沒有它用到的 `SetAccessControl`。
- `cli_install_*` 測試會拒絕繼承了「Authenticated Users 可修改」的執行檔目錄。`build\c` 由 MSYS 建立時擁有者不同，`-ProtectDir` 改不了它的權限：改用 PowerShell 自建一個資料夾、以 `-ProtectDir` 保護，把 `test-runner.exe` 複製進去再執行（已驗證：在 `new-protected-temp-root.ps1` 輸出的暫存根下建 `bin` 子資料夾放複本，並把 `TMP`、`TEMP`、`TMPDIR`、`CBM_CI_TEMP_ROOT` 指到該暫存根，`cli` suite 370 passed、0 failed；在 `build\c` 直接跑則有 6 項 `cli_install_*`／`cli_no_hooks_*` 因 `acl-grants-cross-account-mutation` 失敗。`-ProtectDir` 的路徑從 MSYS2 bash 傳入時可能沒有建出資料夾，所以直接用暫存根下的子資料夾最穩）。
- 完整的 `scripts/test.sh` 契約步驟 0r 起需要建立符號連結的權限（開啟 Windows 開發人員模式或以系統管理員執行）。
- `AppData\Local` 帶有額外 ACL 主體（如 AppContainer、沙箱群組）時，daemon 的祖先目錄安全檢查會拒絕，測試在啟動時就失敗（`failed to create isolated test cache and daemon runtime`）或 4 個 `daemon_ipc` 測試失敗。把 `LOCALAPPDATA` 指到使用者目錄下自建的空資料夾即可，例如 `export LOCALAPPDATA='C:\Users\<you>\cbm-la'`。
- 在 MSYS2 shell 跑 `mcp` suite 時，`detect_changes_scope_tests_answers_test_impact` 會失敗（`decision` 是 `run_all`、理由 `GIT_UNAVAILABLE`），原因是測試 fixture 的暫存 repo 建在 `cbm_tmpdir()`：它只讀 `TEMP`／`TMP`，而 MSYS2 的 `/etc/profile` 把兩者設為 `/tmp`，所以暫存 repo 落在 MSYS 的 `/tmp`，MSYS git 回報的 `/tmp/...` 無法對應成原生路徑，`src/mcp/test_impact_git.c` 的 `gf_native_metadata_path` 只轉換 `/c/...` 形式，其餘拒絕為「Git metadata path is not absolute」。把 `TMP`、`TEMP`、`TMPDIR` 與 `CBM_CI_TEMP_ROOT` 指到使用者目錄下的受保護暫存根（上一條的 `new-protected-temp-root.ps1`，輸出 Windows 形式的路徑）即通過。注意 `MSYSTEM=CLANG64` 要在叫起 `bash.exe -l` 之前就設好，否則找不到 clang64 的執行階段 DLL。

不要啟用 `core.hooksPath scripts/hooks`（pre-commit 會跑完整 lint、建置與測試）。

## 提交

```powershell
pwsh -NoProfile -File tools\dev_check.ps1 && git add -A && git commit -s -m "type(scope): 說明" && git push origin main
```

`-s` 必要（上游 DCO workflow 檢查 `Signed-off-by`）。改動上游持有的檔案時，同一個 commit 要在 [`DIVERGENCE.md`](DIVERGENCE.md) 登記。
