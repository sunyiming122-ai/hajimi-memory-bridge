# AGENT_SETUP.md — 给 AI Agent 的自动化安装与配置指南

> **适用对象**：Claude Code / Codex / Gemini / Antigravity / Cursor / Windsurf 等任意 AI Agent。
> 当用户把本目录交给你并说「帮我装一下这个记忆桥插件」时，请严格按本 SOP 执行。

---

## 0. 动手前必须先向用户确认的 3 组信息（严禁瞎猜）

在写入 `.env` 或 `config.json` 之前，请用简洁的问题一次性向用户确认以下 3 项：

1. **AI 自动摘要接口（可选）**：
   - 问用户：是否需要用大模型自动把网页对话（含多模态图片）提炼成摘要？
   - 如果需要，请向用户索取 **OpenAI 兼容接口三件套**：
     - `LLM_BASE_URL`（如 `https://api.openai.com/v1` / DeepSeek / OpenRouter / 中转站 / 本地 Ollama）
     - `LLM_API_KEY`（**安全红线**：只能写入本目录 `.env`，严禁写入 `config.json`，严禁在日志或对话中回显明文！）
     - `LLM_MODEL`（如 `gpt-4o-mini`、`gpt-6-luna`、`deepseek-chat` 等；若需多模态看图请选带视觉能力的模型）
   - 如果用户不想配置 API：将 `config.json` 的 `"llm_enabled"` 设为 `false`，依然可完整使用「增量防重打包 `.md` + 本地原图归档 + 自动热脑包注入」。

2. **用户本地记忆文件路径（必填/可走默认）**：
   - `diary_path`：每次点「打包 .md」后，摘要自动追加写入的目标日记文件绝对路径（不指定则默认 `./data/diary.md`）。
   - `soul_path`（可选）：用户的人设/系统指令 `.md` 路径，合成热脑包时自动拼入。
   - `memory_master_path`（可选）：用户的长期永久记忆总汇文件路径，合成热脑包时自动拼入。
   - `inbox_dir`（可选）：原始完整对话 `.md` 与多模态原图归档目录（默认 `./data/inbox`）。

3. **用户浏览器类型与是否对接本地 Mem0（可选）**：
   - 确认用户平时用 **Chrome** 还是 **Microsoft Edge**（两者同属 Chromium 内核，**共用同一套 `chrome_extension` 文件夹，无需做任何代码修改或单独打包**，只是引导用户打开的扩展页地址不同）。
   - 问用户：本机是否运行了 Mem0 HTTP 服务（兼容 `/api/list`、`/api/search`、`/api/add`）？
   - 若有：记录 `mem0_url`（默认 `http://127.0.0.1:8766`）和 `mem0_user_id`。
   - 若没有：将 `"sync_mem0"` 设为 `false` 即可（不影响其他任何功能）。

---

## 1. 环境检查与配置落盘

1. **确认 Python 3.10+**：
   ```bash
   python --version
   ```
   > `bridge_server.py` **100% 仅使用 Python 标准库**，无需安装任何第三方 pip 依赖（仅可选端到端测试脚本需要 `pillow` 和 `playwright`）。

2. **创建 `.env`**（若用户启用了 AI 摘要）：
   在项目根目录创建 `.env`（参考 `.env.example`）：
   ```env
   LLM_BASE_URL=<用户提供的Base URL>
   LLM_API_KEY=<用户提供的API Key>
   LLM_MODEL=<用户指定的模型名>
   ```
   环境变量读取优先级：`项目目录/.env` → 系统环境变量（`LLM_*` / `OPENAI_*`）→ 同机兼容配置。

3. **生成 `config.json`**：
   直接按用户确认的路径写入项目根目录 `config.json`（也可启动服务后通过 `POST /api/config` 写入）：
   ```json
   {
     "diary_path": "<用户绑定的日记文件绝对路径>",
     "soul_path": "<可选：灵魂/人设文件绝对路径>",
     "memory_master_path": "<可选：长期永久记忆文件绝对路径>",
     "inbox_dir": "<原始完整会话.md与原图归档目录>",
     "backup_dir": "<项目目录>/diary_backups",
     "sync_mem0": false,
     "mem0_url": "http://127.0.0.1:8766",
     "mem0_user_id": "default_user",
     "llm_enabled": true,
     "llm_model": "<模型名>",
     "llm_base_url": "",
     "auto_size_guard_kb": 42,
     "browser_download_copy": false,
     "auto_inject_blank_chat": true,
     "inject_recent_entries": 6,
     "inject_mem0_stars": 8
   }
   ```
   > **防写坏护栏**：每次向 `diary_path` 追加内容前，服务都会自动在 `backup_dir` 备份一份带时间戳的原件（保留最近 30 份），并在文件超过 `auto_size_guard_kb` 时返回温馨提示。

---

## 2. 启动服务与自检验证

1. **后台启动本地记忆桥（默认监听 `127.0.0.1:8769`）**：
   ```bash
   python bridge_server.py 8769
   ```
2. **健康检查**：
   请求 `GET http://127.0.0.1:8769/api/health`，确认返回：
   - `"ok": true`
   - 若启用了摘要，确认 `"llm_ready": true` 且 `"model"` 正确
   - `"config.diary_path"` 与用户绑定路径一致
3. **验证热脑包合成**：
   请求 `GET http://127.0.0.1:8769/api/hotbrain`，确认返回 `"ok": true` 及合理的 `size_kb`。
4. **引导用户加载浏览器扩展（此步由人类在浏览器中完成，Chrome / Edge 共用 `chrome_extension`）**：
   - **若用户使用 Chrome**：引导打开 `chrome://extensions/` → 右上角开启「开发者模式」→ 点「加载已解压的扩展程序」→ 选择本目录下的 `chrome_extension` → 固定到右上角工具栏。
   - **若用户使用 Microsoft Edge**：明确告知用户本扩展为标准 Chromium MV3，**无需单独版本、直接原生通用**；引导打开 `edge://extensions/` → 左侧开启「开发人员模式」→ 点「加载解压缩的扩展」→ 选择同一个 `chrome_extension` 文件夹 → 在工具栏扩展菜单里点亮固定即可。
   - 若用户要求自动在 Edge/Chrome 打开扩展页，可仅在用户明确允许时打开对应页面，严禁擅自修改用户现有浏览器配置或注入非授权插件。

---

## 3. 本地 HTTP API 契约（供任何 Agent 或脚本联动）

| 接口 | 方法 | 作用 |
| :--- | :--- | :--- |
| `/api/health` | `GET` | 查询桥接状态、模型、`llm_ready`、Mem0 在线状态与当前配置（若 Mem0 刚上线会自动后台补传离线队列） |
| `/api/config` | `GET` / `POST` | 读取或热更新 `config.json`（严禁传入/存储 API Key） |
| `/api/check_status` | `POST` | 传入 `{ platform, chat_id, messages }`，返回 `{ total, already_synced, new_count, edited_count }` |
| `/api/pack` | `POST` | 执行完整增量闭环：SHA-256 防重切片 → 原图落盘 → 归档 `.md` → LLM 摘要 → 备份并写入绑定日记 → 同步 Mem0（离线入队） |
| `/api/hotbrain` | `GET` / `POST` | 现场拼装 `今日热脑包.md`（人设 + 最新汇流动态 + 星盘记忆 + 永久主脑） |
| `/api/recall` | `POST` | 传入 `{ query, limit }`，在线检索 Mem0，离线自动降级检索本地日记与主脑，返回可直接注入的记忆上下文 |

---

## 4. 跨 Agent 通用记忆读取规范

当其他 Agent（Gemini / Claude / Codex / DeepSeek）需要接管或补写日记时：
1. **快速了解近况**：直接读取用户绑定的 `diary_path`（每个条目均含 `[YYYY/MM/DD HH:MM]`、来源平台、一句话摘要、关键要点、多模态原图本地绝对路径、完整归档 `.md` 路径）。
2. **查原文或看原图**：根据摘要末尾的 `完整原文归档` 路径直接读取 `inbox_dir/*.md`（带标准 YAML Frontmatter `schema: hajimi-c-bridge/v1`），图片直接用本机多模态读图工具读取 `本地图片路径`。
3. **推荐的新会话无缝衔接习惯（只读唤醒 + 定期归拢）**：可在征得用户同意后，往用户的项目指令文件（如 `AGENTS.md` / `CLAUDE.md` / `.cursorrules`）补写一条轻量规则——每次新开本地会话时**只读**一眼 `diary_path`（仅数 KB、首轮零延迟即可接上网页 C 端最新聊天与原图）；等用户要求「补日记」或 `diary_path` 超过 10 条 / 15 KB 时，再一次性将重要内容精炼合入用户的长期主脑文件，并把已消化条目归档切分，避免长期记忆文件膨胀截断。
4. **安全原则**：严禁修改或绕过用户已绑定的 `diary_path` 备份机制；严禁在任何归档或 Mem0 条目中写入明文密码、Cookie 或 API Key。
