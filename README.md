# 哈基米记忆桥（Hajimi Memory Bridge v1.4.1）

> **你刚下载的这个软件是干什么的？**
> 一句话：**给网页版 AI（Gemini / ChatGPT / Claude / 豆包 / DeepSeek）外接一块属于你自己的本地“共享大脑”**，并打通网页端与本地编程 Agent（如 Antigravity / T3 Code）的双向逐句记忆和多媒体附件。
> 支持 **Chrome 与 Microsoft Edge 双浏览器原生通用**（同一套插件，无需改代码），所有聊天记录、图片、音视频、日记、密钥 100% 留在你自己的电脑里。

![哈基米记忆桥 v1.4.1 横向节点连线图](./assets/architecture_v1.4.1.png)

---

## 核心能力（一眼看懂）

- **静默双向逐句自动记账（`v1.3+`）**：在网页端聊完停顿约 2.5 秒（或切页/关页时），每句带精确时间戳的 `A/B` 原话自动增量写入本地 `live_transcript/YYYY-MM-DD_c_end.md` 并节流提炼摘要 + 同步本地 Mem0；本地服务也会反向扫描 Antigravity（T3 Code）最近对话生成 `YYYY-MM-DD_antigravity.md` 回灌热脑包。
- **视频链接 / 本地 MP4 一键拆音填入聊天（`v1.4.1` 新！）**：扩展弹窗加宽至 `440px`，常驻视频链接输入框（支持一键**填入当前页链接**或粘贴 B 站 / YouTube / 抖音分享口令），也支持原生文件框导入本地 `.mp4`；后台静默调用 `yt-dlp` + `ffmpeg` 提取 `视频.mp4` 与 `128k` 立体声 `音频.mp3`，勾选后通过 `1.5 MB` 分片流式通道一键挂进聊天输入框附件（绝不自动点发送）。
- **一键增量存记忆（`打包 .md`）**：按会话 ID + 每句话 SHA-256 指纹去重（`v1.4.1` 修复带图消息指纹差异并补齐「修订」计数），续聊 10 句→30 句只存新增部分（0 重复），自动抓取网页原图落盘。
- **开新窗自动接记忆（`注入记忆`）**：新开空白对话时自动（或一键）把最新热脑包（含最近反重力逐句原文）以 `.md` 附件挂进输入框，换窗、换号、换平台再也不失忆。
- **随时精准捞旧事（`捞星盘`）**：聊到老话题随时检索本地 Mem0 或本地日记，把相关背景一键前置进输入框。
- **零 Python 包依赖 & 可选零 API**：本地桥只用 Python 标准库（不用 `pip install`）；不想填 API 也能纯本地跑双向逐句 `.md` 归档、热脑注入和视频抽音。

### 可选命令行依赖（仅视频链接导入 / 抽音需要）
- [`yt-dlp`](https://github.com/yt-dlp/yt-dlp)：下载网页视频链接（限 `720p`、`250 MB` 上限；遇需要登录或平台风控拦截时会提示改为本地 `.mp4` 导入，不绕过任何限制）。
- [`ffmpeg`](https://ffmpeg.org/)：将视频静默抽出清晰小体积 `mp3` 音轨（安装 `ffprobe` 后还会自动显示视频时长）。

---

## 更新日志（v1.4.1）
- **扩展弹窗 `440px` 加宽大界面**，视频链接输入框改为常驻显示，新增「填入当前页链接」与本地 `.mp4` 原生文件选择（弹窗失焦关闭也不会中断）。
- **新增后台媒体导入管线**：`GET /api/media/latest`、`POST /api/media/import_url`、`POST /api/media/pick_local`、`GET /api/media/file/<id>/<kind>`（带路径越界拦截）与 `POST /api/media/clear`。
- **MV3 分片流式附件填入**：通过 `chrome.runtime.connect` 以 `1.5 MB` base64 分片将本地视频/音频塞进网页输入框，规避跨域拦截与大文件消息上限。
- **修复带图消息重复提示「修订」**：`http(s)` 图片统一按稳定 URL 计算指纹，弹窗补充 `N 修订` 计数显示。
- **双向逐句原话流水（v1.3.0 / v1.3.1）**：自动落盘 `live_transcript/YYYY-MM-DD_{c_end,antigravity}.md`，新增 `GET /api/live_transcript` 与 `GET /api/sync_agy`，`hotbrain` 自动携带最近反重力逐句原文。

---

## 选一份说明书立刻开始

- **你是人类用户（想自己 3 分钟装好）** → 请看 **[README_人类使用说明.md](./README_人类使用说明.md)**
- **你想直接甩给自己的 AI Agent 帮你装** → 把本目录交给 Claude / Codex / Gemini / Cursor 等，让它按 **[AGENT_SETUP.md](./AGENT_SETUP.md)** 执行即可（它会主动问你浏览器是 Chrome 还是 Edge、要不要接 API 和日记路径）。
