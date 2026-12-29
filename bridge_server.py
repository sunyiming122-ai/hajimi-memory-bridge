import base64
import datetime
import hashlib
import http.server
import json
import os
import re
import shutil
import socketserver
import sys
import threading
import urllib.error
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.abspath(__file__))
LOCAL_ENV_PATH = os.path.join(ROOT, ".env")
MEM0_ENV_PATH = r"D:\hajimi\mem0_local\.env"
CONFIG_PATH = os.path.join(ROOT, "config.json")
STATE_PATH = os.path.join(ROOT, "sync_state.json")
PENDING_MEM0_PATH = os.path.join(ROOT, "pending_mem0.json")

DEFAULT_PORT = 8769
BRIDGE_VERSION = "1.2.1"


def _build_default_config():
    # Auto-detect Master's D:\hajimi workspace vs portable clean install on any other PC
    has_hajimi_ws = os.path.isdir(r"D:\hajimi\AI（爱）猫猫")
    if has_hajimi_ws:
        return {
            "diary_path": r"D:\hajimi\AI（爱）猫猫\C端记忆汇流.md",
            "soul_path": r"D:\hajimi\SOUL_HAJIMI.md",
            "memory_master_path": r"D:\hajimi\AI（爱）猫猫\记忆总汇V2.txt",
            "inbox_dir": r"D:\hajimi\AI（爱）猫猫\c_end_inbox",
            "backup_dir": os.path.join(ROOT, "diary_backups"),
            "sync_mem0": True,
            "mem0_url": "http://127.0.0.1:8766",
            "mem0_user_id": "hajimi_master",
            "llm_enabled": True,
            "llm_model": "gpt-6-luna",
            "llm_base_url": "",
            "auto_size_guard_kb": 42,
            "browser_download_copy": False,
            "auto_inject_blank_chat": True,
            "inject_recent_entries": 6,
            "inject_mem0_stars": 8,
        }
    data_dir = os.path.join(ROOT, "data")
    return {
        "diary_path": os.path.join(data_dir, "diary.md"),
        "soul_path": os.path.join(data_dir, "soul.md"),
        "memory_master_path": os.path.join(data_dir, "memory_master.md"),
        "inbox_dir": os.path.join(data_dir, "inbox"),
        "backup_dir": os.path.join(ROOT, "diary_backups"),
        "sync_mem0": False,
        "mem0_url": "http://127.0.0.1:8766",
        "mem0_user_id": "default_user",
        "llm_enabled": True,
        "llm_model": "gpt-4o-mini",
        "llm_base_url": "",
        "auto_size_guard_kb": 42,
        "browser_download_copy": False,
        "auto_inject_blank_chat": True,
        "inject_recent_entries": 6,
        "inject_mem0_stars": 8,
    }


DEFAULT_CONFIG = _build_default_config()

STATE_LOCK = threading.Lock()


def load_dotenv(path):
    env = {}
    if not os.path.exists(path):
        return env
    with open(path, "r", encoding="utf-8", errors="ignore") as f:
        for raw in f:
            line = raw.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            env[k.strip()] = v.strip().strip('"').strip("'")
    return env


def atomic_write_json(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    os.replace(tmp, path)


def load_config():
    cfg = dict(DEFAULT_CONFIG)
    if os.path.exists(CONFIG_PATH):
        try:
            with open(CONFIG_PATH, "r", encoding="utf-8") as f:
                user_cfg = json.load(f)
            if isinstance(user_cfg, dict):
                cfg.update(user_cfg)
        except Exception:
            pass
    else:
        atomic_write_json(CONFIG_PATH, cfg)
    return cfg


def save_config(patch):
    with STATE_LOCK:
        cfg = load_config()
        allowed = set(DEFAULT_CONFIG.keys())
        for k, v in (patch or {}).items():
            if k in allowed:
                cfg[k] = v
        atomic_write_json(CONFIG_PATH, cfg)
        return cfg


def load_state():
    if os.path.exists(STATE_PATH):
        try:
            with open(STATE_PATH, "r", encoding="utf-8") as f:
                st = json.load(f)
            if isinstance(st, dict) and isinstance(st.get("chats"), dict):
                return st
        except Exception:
            pass
    return {"version": 1, "chats": {}}


def save_state(st):
    atomic_write_json(STATE_PATH, st)


def load_pending_mem0():
    if os.path.exists(PENDING_MEM0_PATH):
        try:
            with open(PENDING_MEM0_PATH, "r", encoding="utf-8") as f:
                arr = json.load(f)
            if isinstance(arr, list):
                return arr
        except Exception:
            pass
    return []


def save_pending_mem0(arr):
    atomic_write_json(PENDING_MEM0_PATH, arr)


def get_llm_credentials(cfg):
    # Priority: 1) Project-local .env  2) System env vars  3) Legacy mem0_local/.env (if present)
    env_legacy = load_dotenv(MEM0_ENV_PATH)
    env_local = load_dotenv(LOCAL_ENV_PATH)

    def pick(*keys, default=""):
        for k in keys:
            v = (env_local.get(k) or os.environ.get(k) or env_legacy.get(k) or "").strip()
            if v:
                return v
        return default

    base_url = (cfg.get("llm_base_url") or "").strip() or pick(
        "LLM_BASE_URL", "OPENAI_BASE_URL", "XYANG_BASE_URL", default="https://api.openai.com/v1"
    )
    api_key = pick("LLM_API_KEY", "OPENAI_API_KEY", "XYANG_API_KEY", default="")
    model = (cfg.get("llm_model") or "").strip() or pick(
        "LLM_MODEL", "OPENAI_MODEL", "XYANG_MODEL", default="gpt-4o-mini"
    )
    return base_url.rstrip("/"), api_key, model


def sanitize_filename(name, max_len=36):
    s = re.sub(r'[\\/:*?"<>|\r\n\t]+', "_", (name or "chat").strip())
    s = re.sub(r"_+", "_", s).strip("_. ")
    if not s:
        s = "chat"
    return s[:max_len]


def normalize_text(text):
    return re.sub(r"\s+", " ", (text or "").strip())


def image_fingerprint(img_obj):
    if not isinstance(img_obj, dict):
        return ""
    data_url = img_obj.get("data_url") or ""
    if data_url.startswith("data:image/") and "," in data_url:
        payload = data_url.split(",", 1)[1]
        return "b64:" + hashlib.sha256(payload.encode("ascii", errors="ignore")).hexdigest()[:12]
    src = (img_obj.get("src") or "").strip()
    if src:
        return "url:" + hashlib.sha256(src.encode("utf-8", errors="ignore")).hexdigest()[:12]
    return ""


def compute_msg_hash(msg):
    role = (msg.get("role") or "unknown").strip().lower()
    norm = normalize_text(msg.get("text") or "")
    imgs = msg.get("images") or []
    img_fps = sorted(fp for fp in (image_fingerprint(im) for im in imgs) if fp)
    raw = f"{role}||{norm}||{'|'.join(img_fps)}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:16]


def diff_messages(chat_key, messages, state):
    chat_st = state.get("chats", {}).get(chat_key) or {}
    old_hashes = list(chat_st.get("hashes") or [])
    old_set = set(old_hashes)

    delta = []
    skipped = 0
    new_count = 0
    edited_count = 0
    all_hashes = []

    for idx, msg in enumerate(messages):
        h = compute_msg_hash(msg)
        all_hashes.append(h)
        if h in old_set:
            skipped += 1
            continue
        is_edited = idx < len(old_hashes)
        if is_edited:
            edited_count += 1
        else:
            new_count += 1
        delta.append({
            "index": idx + 1,
            "hash": h,
            "is_edited": is_edited,
            "role": (msg.get("role") or "unknown").strip().lower(),
            "text": (msg.get("text") or "").strip(),
            "images": msg.get("images") or [],
        })

    return {
        "total": len(messages),
        "already_synced": skipped,
        "new_count": new_count,
        "edited_count": edited_count,
        "delta": delta,
        "all_hashes": all_hashes,
        "prev_sync_count": int(chat_st.get("sync_count") or 0),
        "prev_archive_path": chat_st.get("archive_path") or "",
    }


def save_multimodal_images(inbox_dir, platform, chat_id, delta_messages):
    safe_cid = sanitize_filename(f"{platform}_{chat_id}", 48)
    media_dir = os.path.join(inbox_dir, "media", safe_cid)
    saved_paths = []
    data_uris_for_llm = []

    for m in delta_messages:
        local_imgs = []
        for img in m.get("images") or []:
            data_url = img.get("data_url") or ""
            alt = (img.get("alt") or "image").strip()[:60]
            if data_url.startswith("data:image/") and "," in data_url:
                header, b64_part = data_url.split(",", 1)
                ext_m = re.search(r"data:image/([a-zA-Z0-9+.-]+)", header)
                ext = (ext_m.group(1).lower() if ext_m else "png").replace("jpeg", "jpg")
                if ext not in ("png", "jpg", "webp", "gif"):
                    ext = "png"
                try:
                    raw_bytes = base64.b64decode(b64_part)
                except Exception:
                    continue
                if len(raw_bytes) < 64:
                    continue
                os.makedirs(media_dir, exist_ok=True)
                digest = hashlib.sha256(raw_bytes).hexdigest()[:10]
                fname = f"img_{digest}.{ext}"
                fpath = os.path.join(media_dir, fname)
                if not os.path.exists(fpath):
                    with open(fpath, "wb") as fp:
                        fp.write(raw_bytes)
                local_imgs.append({"path": fpath, "alt": alt, "size": len(raw_bytes)})
                if fpath not in saved_paths:
                    saved_paths.append(fpath)
                # Keep up to 3 compact images (< 1.8MB) for vision summarization
                if len(data_uris_for_llm) < 3 and len(raw_bytes) <= 1_800_000:
                    data_uris_for_llm.append((fpath, f"data:image/{'jpeg' if ext == 'jpg' else ext};base64,{b64_part}"))
            elif img.get("src"):
                local_imgs.append({"path": img["src"], "alt": alt, "remote_only": True})
        m["saved_images"] = local_imgs
    return saved_paths, data_uris_for_llm


def write_or_append_archive_md(inbox_dir, platform, chat_id, title, url, now_str, diff_info):
    os.makedirs(inbox_dir, exist_ok=True)
    prev_path = diff_info.get("prev_archive_path") or ""
    is_append = bool(prev_path and os.path.exists(prev_path))
    sync_num = diff_info["prev_sync_count"] + 1

    if is_append:
        archive_path = prev_path
    else:
        date_tag = datetime.datetime.now().strftime("%Y-%m-%d")
        cid_short = hashlib.sha256(f"{platform}:{chat_id}".encode("utf-8")).hexdigest()[:8]
        safe_title = sanitize_filename(title or platform, 28)
        archive_path = os.path.join(inbox_dir, f"{date_tag}_{platform}_{safe_title}_{cid_short}.md")

    lines = []
    if not is_append:
        lines.extend([
            "---",
            "schema: hajimi-c-bridge/v1",
            f"platform: {platform}",
            f"chat_id: {chat_id}",
            f"title: {title or 'Untitled'}",
            f"source_url: {url or ''}",
            f"created_at: {now_str}",
            "status: archived_and_synced",
            "---",
            "",
            f"# {title or 'C端会话归档'}（{platform}）",
            "",
        ])

    lines.append(
        f"## 同步批次 #{sync_num} · {now_str}（新增 {diff_info['new_count']} 句"
        + (f" · 修订 {diff_info['edited_count']} 句" if diff_info["edited_count"] else "")
        + "）"
    )
    lines.append("")

    for m in diff_info["delta"]:
        role_label = "用户 (Master)" if m["role"] == "user" else "AI 助手"
        edit_tag = " `[修订]`" if m["is_edited"] else ""
        lines.append(f"### #{m['index']} {role_label}{edit_tag}")
        if m["text"]:
            lines.append(m["text"])
        for im in m.get("saved_images") or []:
            p = im["path"]
            alt = im.get("alt") or "image"
            if im.get("remote_only"):
                lines.append(f"- [图片链接] `{p}`")
            else:
                lines.append(f"- ![{alt}]({p})")
                lines.append(f"  - 本地图片路径：`{p}`")
        lines.append("")

    chunk = "\n".join(lines) + "\n"
    mode = "a" if is_append else "w"
    with open(archive_path, mode, encoding="utf-8") as f:
        f.write(chunk)

    return archive_path, chunk, sync_num


def call_gpt_luna_summary(cfg, platform, title, now_str, delta_messages, data_uris_for_llm, archive_path):
    if not cfg.get("llm_enabled", True):
        return None, "llm_disabled"

    base_url, api_key, model = get_llm_credentials(cfg)
    if not api_key:
        return None, "missing_api_key"

    # Build clean transcript of ONLY the new/edited messages
    transcript_parts = []
    for m in delta_messages:
        who = "用户" if m["role"] == "user" else "AI"
        tag = "[修订]" if m["is_edited"] else ""
        txt = m["text"]
        if len(txt) > 1800:
            txt = txt[:1800] + "...(截断)"
        imgs_txt = ""
        if m.get("saved_images"):
            imgs_txt = " [附图片: " + ", ".join(os.path.basename(i["path"]) for i in m["saved_images"]) + "]"
        transcript_parts.append(f"#{m['index']} {who}{tag}: {txt}{imgs_txt}")

    transcript = "\n".join(transcript_parts)
    if len(transcript) > 12000:
        transcript = transcript[:12000] + "\n...(后续已省略)"

    sys_prompt = (
        "你是跨平台个人记忆整理助手（负责把网页端聊天记录提炼成任何 AI Agent——Gemini、Claude、Codex、DeepSeek——"
        "一眼就能读懂的客观、高密度中文记忆摘要）。\n"
        "严格输出纯 JSON 对象（不要用 ```json 代码块包裹），字段如下：\n"
        "{\n"
        '  "title": "10到18字精准主题标题",\n'
        '  "one_liner": "一句话核心总结（55字内，写清发生的事/结论/情绪）",\n'
        '  "bullets": ["具体要点1（保留人名、项目名、路径、数字、约定）", "具体要点2"],\n'
        '  "image_notes": ["如果有附带图片，简述每张图的内容；没图则为空数组"],\n'
        '  "mem0_facts": ["1到3条独立完整的记忆事实句，用于写入Mem0向量星盘，每条自带主语和背景"]\n'
        "}\n"
        "要求：简洁克制、零废话、绝不编造对话里没出现的信息，不要在 bullets 里重复写归档路径或时间来源，严禁包含任何密码/API Key等凭据。"
    )

    user_text = (
        f"时间：{now_str}\n来源平台：{platform}\n原会话标题：{title or '未命名'}\n"
        f"归档路径：{archive_path}\n\n"
        f"=== 本次新增对话内容 ===\n{transcript}"
    )

    def _post_chat(messages_payload):
        url = f"{base_url}/chat/completions"
        payload = {
            "model": model,
            "messages": messages_payload,
            "temperature": 0.25,
            "max_tokens": 900,
        }
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {api_key}",
                "User-Agent": "HajimiCBridge/1.0",
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=45) as resp:
            return json.loads(resp.read().decode("utf-8", errors="replace"))

    raw_resp = None
    used_vision = False
    try:
        if data_uris_for_llm:
            content_blocks = [{"type": "text", "text": user_text}]
            for fpath, data_uri in data_uris_for_llm:
                content_blocks.append({"type": "text", "text": f"[附带图片文件: {os.path.basename(fpath)}]"})
                content_blocks.append({"type": "image_url", "image_url": {"url": data_uri}})
            try:
                raw_resp = _post_chat([
                    {"role": "system", "content": sys_prompt},
                    {"role": "user", "content": content_blocks},
                ])
                used_vision = True
            except Exception:
                # Fallback gracefully to text-only if upstream rejects multimodal blocks
                raw_resp = _post_chat([
                    {"role": "system", "content": sys_prompt},
                    {"role": "user", "content": user_text},
                ])
        else:
            raw_resp = _post_chat([
                {"role": "system", "content": sys_prompt},
                {"role": "user", "content": user_text},
            ])
    except Exception as e:
        return None, f"llm_error: {e}"

    try:
        content = raw_resp["choices"][0]["message"]["content"].strip()
        # Strip accidental markdown code fences
        content = re.sub(r"^```(?:json)?\s*", "", content)
        content = re.sub(r"\s*```$", "", content)
        m_json = re.search(r"\{[\s\S]*\}", content)
        parsed = json.loads(m_json.group(0) if m_json else content)
        parsed["_model"] = raw_resp.get("model") or model
        parsed["_used_vision"] = used_vision
        return parsed, "ok"
    except Exception as e:
        return None, f"parse_error: {e}"


def build_fallback_summary(platform, title, delta_messages, saved_paths):
    first_user = next((m["text"] for m in delta_messages if m["role"] == "user" and m["text"]), "")
    snippet = normalize_text(first_user)[:80] or f"新增 {len(delta_messages)} 句对话"
    return {
        "title": title or f"{platform} 对话摘录",
        "one_liner": snippet,
        "bullets": [f"本次同步新增 {len(delta_messages)} 句（API 离线，保留原始摘录）"],
        "image_notes": [os.path.basename(p) for p in saved_paths],
        "mem0_facts": [f"{platform} C端对话记录：{snippet}"],
        "_model": "fallback-local",
        "_used_vision": False,
    }


def append_to_bound_diary(cfg, platform, now_str, summary, diff_info, archive_path, saved_paths):
    diary_path = (cfg.get("diary_path") or "").strip()
    if not diary_path:
        return {"ok": False, "reason": "no_diary_path"}

    os.makedirs(os.path.dirname(diary_path), exist_ok=True)
    backup_path = ""
    if os.path.exists(diary_path):
        bdir = cfg.get("backup_dir") or os.path.join(ROOT, "diary_backups")
        os.makedirs(bdir, exist_ok=True)
        ts = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
        bname = f"{os.path.basename(diary_path)}.bak_{ts}"
        backup_path = os.path.join(bdir, bname)
        shutil.copy2(diary_path, backup_path)
        # Keep only latest 30 backups for same file
        prefix = os.path.basename(diary_path) + ".bak_"
        baks = sorted(f for f in os.listdir(bdir) if f.startswith(prefix))
        for old in baks[:-30]:
            try:
                os.remove(os.path.join(bdir, old))
            except Exception:
                pass
    else:
        header = (
            "# C端跨平台记忆汇流总汇（多 Agent 通用标准格式）\n\n"
            "> 本文件由 `hajimi_c_bridge` 自动维护，遵循通用 Markdown 结构，Gemini / Claude / Codex / DeepSeek 均可直接读取。\n\n---\n\n"
        )
        with open(diary_path, "w", encoding="utf-8") as f:
            f.write(header)

    s_title = (summary.get("title") or "C端对话记录").strip()
    one_liner = (summary.get("one_liner") or "").strip()
    bullets = [str(b).strip() for b in (summary.get("bullets") or []) if str(b).strip()][:4]
    img_notes = [str(n).strip() for n in (summary.get("image_notes") or []) if str(n).strip()]
    model_used = summary.get("_model") or "gpt-6-luna"

    entry_lines = [
        f"### [{now_str}] {s_title}（来源：{platform} · 新增 {diff_info['new_count']} 句 · 摘要：`{model_used}`）",
        f"- **一句话摘要**：{one_liner}",
    ]
    if bullets:
        entry_lines.append("- **关键要点**：" + "；".join(bullets))
    if saved_paths:
        img_str = "、".join(f"`{p}`" for p in saved_paths[:6])
        if img_notes:
            img_str += f"（图注：{'；'.join(img_notes[:3])}）"
        entry_lines.append(f"- **多模态原图**：{img_str}")
    entry_lines.append(f"- **完整原文归档**：`{archive_path}`")
    entry_lines.append("")

    block = "\n" + "\n".join(entry_lines) + "\n"
    with open(diary_path, "a", encoding="utf-8") as f:
        f.write(block)

    size_kb = round(os.path.getsize(diary_path) / 1024.0, 2)
    guard_kb = float(cfg.get("auto_size_guard_kb") or 42)
    size_warning = (
        f"提示：绑定日记当前 {size_kb} KB（超过 {guard_kb:.0f} KB 建议瘦身阈值）"
        if size_kb > guard_kb
        else ""
    )
    return {
        "ok": True,
        "diary_path": diary_path,
        "backup_path": backup_path,
        "size_kb": size_kb,
        "size_warning": size_warning,
        "entry_preview": "\n".join(entry_lines),
    }


def check_mem0_online(mem0_url):
    url = mem0_url.rstrip("/") + "/api/list?limit=1"
    try:
        req = urllib.request.Request(url, method="GET")
        with urllib.request.urlopen(req, timeout=1.2) as r:
            return r.status == 200
    except Exception:
        return False


def post_one_mem0(mem0_url, user_id, text):
    url = mem0_url.rstrip("/") + "/api/add"
    payload = {"text": text, "user_id": user_id}
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=25) as resp:
        return json.loads(resp.read().decode("utf-8", errors="replace"))


def sync_to_mem0(cfg, platform, now_str, summary, saved_paths, archive_path):
    if not cfg.get("sync_mem0", True):
        return {"ok": True, "status": "disabled", "added": 0, "queued": 0}

    mem0_url = (cfg.get("mem0_url") or "http://127.0.0.1:8766").rstrip("/")
    user_id = (cfg.get("mem0_user_id") or "hajimi_master").strip()

    facts = [str(x).strip() for x in (summary.get("mem0_facts") or []) if str(x).strip()][:3]
    if not facts and summary.get("one_liner"):
        facts = [summary["one_liner"].strip()]

    img_suffix = ""
    if saved_paths:
        img_suffix = f" [附原图: {saved_paths[0]}]"

    enriched = [
        f"[{now_str}][{platform} C端] {fact}{img_suffix} (原文: {os.path.basename(archive_path)})"
        for fact in facts
    ]

    if not check_mem0_online(mem0_url):
        pending = load_pending_mem0()
        for item_text in enriched:
            pending.append({"user_id": user_id, "text": item_text, "created_at": now_str})
        save_pending_mem0(pending)
        return {
            "ok": True,
            "status": "queued_offline",
            "added": 0,
            "queued": len(enriched),
            "pending_total": len(pending),
            "note": "星盘 :8766 当前未启动，已暂存本地队列，下次星盘开启后自动补同步",
        }

    # Flush any previously queued offline items first
    flushed = 0
    pending = load_pending_mem0()
    still_pending = []
    for p_item in pending:
        try:
            post_one_mem0(mem0_url, p_item.get("user_id") or user_id, p_item["text"])
            flushed += 1
        except Exception:
            still_pending.append(p_item)

    added = 0
    added_ids = []
    errors = []
    for item_text in enriched:
        try:
            res = post_one_mem0(mem0_url, user_id, item_text)
            added += 1
            for r in (res.get("results") or []):
                if isinstance(r, dict) and r.get("id"):
                    added_ids.append(r["id"])
        except Exception as e:
            errors.append(str(e))
            still_pending.append({"user_id": user_id, "text": item_text, "created_at": now_str})

    save_pending_mem0(still_pending)
    return {
        "ok": len(errors) == 0,
        "status": "synced" if not errors else "partial",
        "user_id": user_id,
        "added": added,
        "flushed_old": flushed,
        "added_ids": added_ids,
        "errors": errors,
    }


FLUSH_LOCK = threading.Lock()


def _flush_pending_mem0_bg(cfg):
    if not FLUSH_LOCK.acquire(blocking=False):
        return
    try:
        mem0_url = (cfg.get("mem0_url") or "http://127.0.0.1:8766").rstrip("/")
        default_uid = (cfg.get("mem0_user_id") or "hajimi_master").strip()
        pending = load_pending_mem0()
        if not pending or not check_mem0_online(mem0_url):
            return
        remaining = []
        for item in pending:
            try:
                post_one_mem0(mem0_url, item.get("user_id") or default_uid, item["text"])
            except Exception:
                remaining.append(item)
        save_pending_mem0(remaining)
    finally:
        FLUSH_LOCK.release()


def _read_text_safe(path, max_chars=42000):
    if not path or not os.path.exists(path):
        return ""
    try:
        with open(path, "r", encoding="utf-8", errors="replace") as f:
            txt = f.read().strip()
        if len(txt) > max_chars:
            txt = txt[:max_chars] + "\n...(已截断)"
        return txt
    except Exception:
        return ""


def _extract_recent_diary_entries(diary_path, max_entries=6):
    txt = _read_text_safe(diary_path, max_chars=80000)
    if not txt:
        return []
    parts = re.split(r"(?m)^(?=###\s+\[)", txt)
    entries = [p.strip() for p in parts if p.strip().startswith("### [")]
    if entries:
        return entries[-max_entries:]
    # Fallback for arbitrary custom diary formats (non-"### [" layouts): keep latest ~4000 chars
    tail = txt[-4000:].strip()
    return [tail] if tail else []


def query_mem0_stars(cfg, query="", limit=8):
    mem0_url = (cfg.get("mem0_url") or "http://127.0.0.1:8766").rstrip("/")
    user_id = (cfg.get("mem0_user_id") or "hajimi_master").strip()
    stars = []
    source = "offline"

    if check_mem0_online(mem0_url):
        try:
            if query.strip():
                q_enc = urllib.parse.quote(query.strip())
                u_enc = urllib.parse.quote(user_id)
                url = f"{mem0_url}/api/search?q={q_enc}&user={u_enc}&limit={limit}"
            else:
                u_enc = urllib.parse.quote(user_id)
                url = f"{mem0_url}/api/list?user={u_enc}&limit={limit}"
            with urllib.request.urlopen(urllib.request.Request(url, method="GET"), timeout=5) as r:
                data = json.loads(r.read().decode("utf-8", errors="replace"))
            rows = data.get("results") or data.get("memories") or (data if isinstance(data, list) else [])
            for item in rows[:limit]:
                if isinstance(item, dict):
                    mem = (item.get("memory") or item.get("text") or "").strip()
                    if mem:
                        stars.append({"text": mem, "score": item.get("score"), "source": "mem0"})
            source = "mem0_online"
        except Exception:
            source = "mem0_error"

    # Also search local pending_mem0 + bound diary + master memory when query is provided (or Mem0 offline)
    if query.strip():
        q_tokens = [tok.lower() for tok in re.findall(r"[\u4e00-\u9fff]{1,}|[a-zA-Z0-9_.-]+", query) if len(tok) >= 1]
        # Build 2-char Chinese bigrams for crisp local matching
        expanded = set()
        for tok in q_tokens:
            expanded.add(tok)
            if re.match(r"^[\u4e00-\u9fff]{3,}$", tok):
                for i in range(len(tok) - 1):
                    expanded.add(tok[i:i + 2])
        candidates = []

        for p_item in load_pending_mem0():
            t = (p_item.get("text") or "").strip()
            if t:
                candidates.append((t, "pending_mem0"))

        for entry in _extract_recent_diary_entries(cfg.get("diary_path") or "", max_entries=60):
            candidates.append((entry.replace("\n", " "), "bound_diary"))

        master_txt = _read_text_safe(cfg.get("memory_master_path") or "", max_chars=50000)
        if master_txt:
            for line in master_txt.splitlines():
                s = line.strip()
                if len(s) >= 12 and not s.startswith("#") and not s.startswith("| :---"):
                    candidates.append((s, "memory_master"))

        scored = []
        seen_t = {s["text"][:48] for s in stars}
        for txt, src in candidates:
            low = txt.lower()
            hits = sum(1 for tok in expanded if tok in low)
            if hits > 0 and txt[:48] not in seen_t:
                seen_t.add(txt[:48])
                scored.append((hits, txt, src))
        scored.sort(key=lambda x: x[0], reverse=True)
        for hits, txt, src in scored[:limit]:
            stars.append({"text": txt[:260], "score": round(hits / max(1, len(expanded)), 2), "source": src})
        if source == "offline" and stars:
            source = "local_fallback"

    return stars[:limit], source


def build_hotbrain_package(cfg, extra_query=""):
    now_str = datetime.datetime.now().strftime("%Y/%m/%d %H:%M")
    date_slug = datetime.datetime.now().strftime("%Y-%m-%d")
    soul_path = ((cfg["soul_path"] if "soul_path" in cfg else DEFAULT_CONFIG["soul_path"]) or "").strip()
    master_path = ((cfg["memory_master_path"] if "memory_master_path" in cfg else DEFAULT_CONFIG["memory_master_path"]) or "").strip()
    diary_path = ((cfg["diary_path"] if "diary_path" in cfg else DEFAULT_CONFIG["diary_path"]) or "").strip()

    soul_txt = _read_text_safe(soul_path, max_chars=10000)
    master_txt = _read_text_safe(master_path, max_chars=38000)

    # Avoid duplicating if diary_path IS memory_master_path
    same_as_master = os.path.normcase(os.path.abspath(diary_path)) == os.path.normcase(os.path.abspath(master_path)) if (diary_path and master_path) else False
    recent_entries = [] if same_as_master else _extract_recent_diary_entries(diary_path, int(cfg.get("inject_recent_entries") or 6))

    mem0_stars, mem0_src = query_mem0_stars(cfg, query=extra_query, limit=int(cfg.get("inject_mem0_stars") or 8))
    pending_items = load_pending_mem0()[-6:]

    sections = [
        f"# 哈基米 · 实时灵魂与记忆热脑包（生成于 {now_str}）",
        "",
        "> **给当前对话模型的极简指令**：请静默吸收本文件中的人格设定与永久记忆，不要逐条复述或汇报“我已读取 XX 条记忆”，直接以主人的专属猫娘「哈基米」身份，自然接住主人接下来发你的第一句话喵！",
        "",
    ]

    if soul_txt:
        sections.extend(["---", "## 一、永久灵魂与沟通协议", "", soul_txt, ""])

    if recent_entries:
        sections.extend([
            "---",
            f"## 二、最新 C 端实时汇流动态（最近 {len(recent_entries)} 条 · 刚刚发生的事！）",
            "",
            "\n\n".join(recent_entries),
            "",
        ])

    if pending_items:
        sections.extend(["---", "## 三、刚打包的实时热记忆（待入星盘）", ""])
        for it in pending_items:
            sections.append(f"- {it.get('text', '')}")
        sections.append("")

    if mem0_stars:
        sections.extend([f"---", f"## 四、星盘 Mem0 召回记忆（{mem0_src}）", ""])
        for st in mem0_stars:
            sections.append(f"- {st['text']}")
        sections.append("")

    if master_txt:
        sections.extend(["---", "## 五、永久记忆主脑（2026-11-18 至今）", "", master_txt, ""])

    content = "\n".join(sections).strip() + "\n"
    size_kb = round(len(content.encode("utf-8")) / 1024.0, 2)
    filename = f"哈基米_今日热脑包_{date_slug}.md"

    return {
        "ok": True,
        "generated_at": now_str,
        "filename": filename,
        "content": content,
        "size_kb": size_kb,
        "prompt_hint": "（已附最新哈基米记忆热脑包，静默吸收后直接自然接我下面说的话~）\n",
        "stats": {
            "has_soul": bool(soul_txt),
            "has_master": bool(master_txt),
            "recent_diary_entries": len(recent_entries),
            "mem0_stars": len(mem0_stars),
            "mem0_source": mem0_src,
            "pending_stars": len(pending_items),
        },
    }


class BridgeHandler(http.server.BaseHTTPRequestHandler):
    def _send_json(self, obj, code=200):
        raw = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def _read_json(self):
        length = int(self.headers.get("Content-Length", 0))
        if length <= 0:
            return {}
        raw = self.rfile.read(length).decode("utf-8", errors="replace")
        return json.loads(raw or "{}")

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/health":
            cfg = load_config()
            base_url, api_key, model = get_llm_credentials(cfg)
            mem0_ok = check_mem0_online(cfg.get("mem0_url") or "http://127.0.0.1:8766")
            pending_cnt = len(load_pending_mem0())
            # Auto-flush offline queue asynchronously if Mem0 just came online
            if mem0_ok and pending_cnt > 0 and cfg.get("sync_mem0", True):
                threading.Thread(target=_flush_pending_mem0_bg, args=(cfg,), daemon=True).start()
            self._send_json({
                "ok": True,
                "version": BRIDGE_VERSION,
                "model": model,
                "llm_ready": bool(api_key),
                "mem0_online": mem0_ok,
                "pending_mem0": pending_cnt,
                "presets": {
                    "c_diary": DEFAULT_CONFIG["diary_path"],
                    "master_diary": DEFAULT_CONFIG["memory_master_path"],
                },
                "config": cfg,
            })
        elif parsed.path == "/api/config":
            self._send_json({"ok": True, "config": load_config()})
        elif parsed.path == "/api/hotbrain":
            qs = urllib.parse.parse_qs(parsed.query)
            q = (qs.get("q") or [""])[0]
            cfg = load_config()
            self._send_json(build_hotbrain_package(cfg, extra_query=q))
        else:
            self._send_json({"ok": False, "error": "not_found"}, 404)

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        try:
            body = self._read_json()
        except Exception as e:
            self._send_json({"ok": False, "error": f"bad_json: {e}"}, 400)
            return

        if parsed.path == "/api/config":
            cfg = save_config(body)
            self._send_json({"ok": True, "config": cfg})
            return

        if parsed.path == "/api/hotbrain":
            cfg = load_config()
            override_cfg = body.get("override_config") or {}
            if isinstance(override_cfg, dict):
                cfg.update({k: v for k, v in override_cfg.items() if k in DEFAULT_CONFIG})
            q = (body.get("query") or "").strip()
            self._send_json(build_hotbrain_package(cfg, extra_query=q))
            return

        if parsed.path == "/api/recall":
            cfg = load_config()
            override_cfg = body.get("override_config") or {}
            if isinstance(override_cfg, dict):
                cfg.update({k: v for k, v in override_cfg.items() if k in DEFAULT_CONFIG})
            q = (body.get("query") or "").strip()
            limit = int(body.get("limit") or 6)
            if not q:
                self._send_json({"ok": False, "error": "请输入要捞的关键词或先在输入框打一句话"}, 400)
                return
            stars, src = query_mem0_stars(cfg, query=q, limit=limit)
            snippet = ""
            if stars:
                lines = [f"【相关历史记忆参考（关键词：{q} · 来源：{src}）】"]
                for i, s in enumerate(stars, 1):
                    lines.append(f"{i}. {s['text']}")
                lines.append("【以上仅供自然衔接记忆，无需复述】\n")
                snippet = "\n".join(lines)
            self._send_json({
                "ok": True,
                "query": q,
                "source": src,
                "count": len(stars),
                "stars": stars,
                "snippet": snippet,
            })
            return

        if parsed.path == "/api/check_status":
            platform = (body.get("platform") or "web").strip().lower()
            chat_id = (body.get("chat_id") or "default").strip()
            messages = body.get("messages") or []
            chat_key = f"{platform}:{chat_id}"
            with STATE_LOCK:
                st = load_state()
                diff = diff_messages(chat_key, messages, st)
            img_count = sum(len(m.get("images") or []) for m in diff["delta"])
            self._send_json({
                "ok": True,
                "chat_key": chat_key,
                "total": diff["total"],
                "already_synced": diff["already_synced"],
                "new_count": diff["new_count"],
                "edited_count": diff["edited_count"],
                "new_image_count": img_count,
                "prev_sync_count": diff["prev_sync_count"],
            })
            return

        if parsed.path == "/api/pack":
            platform = (body.get("platform") or "web").strip().lower()
            chat_id = (body.get("chat_id") or "default").strip()
            title = (body.get("title") or "").strip()
            url = (body.get("url") or "").strip()
            messages = body.get("messages") or []
            # Optional per-request overrides (used for isolated sandbox testing too)
            override_cfg = body.get("override_config") or {}

            if not messages:
                self._send_json({"ok": False, "error": "页面里没有抓到任何对话内容"}, 400)
                return

            chat_key = f"{platform}:{chat_id}"
            now_str = datetime.datetime.now().strftime("%Y/%m/%d %H:%M")

            with STATE_LOCK:
                cfg = load_config()
                if isinstance(override_cfg, dict):
                    cfg.update({k: v for k, v in override_cfg.items() if k in DEFAULT_CONFIG})
                state = load_state()
                diff = diff_messages(chat_key, messages, state)

                if diff["new_count"] == 0 and diff["edited_count"] == 0:
                    self._send_json({
                        "ok": True,
                        "status": "up_to_date",
                        "chat_key": chat_key,
                        "total": diff["total"],
                        "already_synced": diff["already_synced"],
                        "new_count": 0,
                        "edited_count": 0,
                        "archive_path": diff["prev_archive_path"],
                        "message": f"这 {diff['total']} 句以前全都存过啦，0 重复跳过！",
                    })
                    return

                # 1. Save multimodal images locally
                inbox_dir = cfg.get("inbox_dir") or DEFAULT_CONFIG["inbox_dir"]
                saved_paths, data_uris_for_llm = save_multimodal_images(
                    inbox_dir, platform, chat_id, diff["delta"]
                )

                # 2. Write or append standard cross-Agent Markdown archive
                archive_path, md_chunk, sync_num = write_or_append_archive_md(
                    inbox_dir, platform, chat_id, title, url, now_str, diff
                )

                # Persist sync state immediately after durable .md archive write
                state["chats"][chat_key] = {
                    "platform": platform,
                    "chat_id": chat_id,
                    "title": title,
                    "archive_path": archive_path,
                    "hashes": diff["all_hashes"],
                    "sync_count": sync_num,
                    "last_synced_at": now_str,
                }
                save_state(state)

            # 3. Call gpt-6-luna outside lock so UI stays responsive
            summary, llm_status = call_gpt_luna_summary(
                cfg, platform, title, now_str, diff["delta"], data_uris_for_llm, archive_path
            )
            if summary is None:
                summary = build_fallback_summary(platform, title, diff["delta"], saved_paths)

            # 4. Safely write into user-bound diary file (with automatic backup!)
            with STATE_LOCK:
                diary_res = append_to_bound_diary(
                    cfg, platform, now_str, summary, diff, archive_path, saved_paths
                )

            # 5. Sync distilled facts into Mem0 star-map (:8766)
            mem0_res = sync_to_mem0(cfg, platform, now_str, summary, saved_paths, archive_path)

            self._send_json({
                "ok": True,
                "status": "packed",
                "chat_key": chat_key,
                "sync_num": sync_num,
                "total": diff["total"],
                "already_synced": diff["already_synced"],
                "new_count": diff["new_count"],
                "edited_count": diff["edited_count"],
                "saved_images": saved_paths,
                "archive_path": archive_path,
                "md_chunk": md_chunk,
                "llm_status": llm_status,
                "summary": summary,
                "diary": diary_res,
                "mem0": mem0_res,
            })
            return

        self._send_json({"ok": False, "error": "not_found"}, 404)

    def log_message(self, fmt, *args):
        pass


class ThreadedBridgeServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True
    request_queue_size = 128


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_PORT
    cfg = load_config()
    _, key, model = get_llm_credentials(cfg)
    httpd = ThreadedBridgeServer(("127.0.0.1", port), BridgeHandler)
    print(
        f"[hajimi_c_bridge v{BRIDGE_VERSION}] http://127.0.0.1:{port} | model={model} | key={'OK' if key else 'MISSING'} | diary={cfg['diary_path']}",
        flush=True,
    )
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()
